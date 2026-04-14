import express from "express";
import { db } from "../db.js";

const router = express.Router();

/* ================= RECEIPT NUMBER ================= */

function generateReceiptNo(){

const now = new Date();

const pad = n => String(n).padStart(2,"0");

return `REC${
pad(now.getFullYear()%100)
}${pad(now.getMonth()+1)
}${pad(now.getDate())
}${pad(now.getHours())
}${pad(now.getMinutes())
}${pad(now.getSeconds())}`;

}

/* =================================================
CREATE RECEIPT
POST /api/payment-in/create
================================================= */

router.post("/create", async (req,res)=>{

    const conn = await db.getConnection();
    
    try{
    
    const {
      receipt_date,
      account_type,
      reference_name,
      party_name,
      mobile_no,
      amount,
      remarks
    } = req.body;
    
    if(!mobile_no || !/^[0-9]{10}$/.test(mobile_no)){
      return res.status(400).json({ success:false, message:"Valid mobile required" });
    }
    
    if(!amount || Number(amount) <= 0){
      return res.status(400).json({ success:false, message:"Invalid amount" });
    }
    
    await conn.beginTransaction();
    
    const receiptNo = generateReceiptNo();
    
    /* ================= INSERT RECEIPT ================= */
    
    await conn.query(`
    INSERT INTO payment_in
    (receipt_no,receipt_date,account_type,reference_name,party_name,mobile_no,amount,remarks)
    VALUES (?,?,?,?,?,?,?,?)
    `,[
      receiptNo,
      receipt_date,
      account_type,
      reference_name || null,
      party_name,
      mobile_no,
      amount,
      remarks || null
    ]);

    /* ================= GET TOTAL PENDING ================= */

const [[totalRow]] = await conn.query(`
SELECT IFNULL(SUM(pending_amount),0) AS totalPending
FROM invoices
WHERE customer_mobile = ?
AND pending_amount > 0
AND is_cancelled = 0
`, [mobile_no]);

const totalPending = Number(totalRow.totalPending || 0);

/* ================= VALIDATION ================= */

if(Number(amount) > totalPending){

return res.status(400).json({
  success:false,
  message:`Amount exceeds total pending ₹${totalPending}`
});

}
    
    /* ================= APPLY PAYMENT TO INVOICES ================= */
    
    let remaining = Number(amount);
    
    /* GET PENDING INVOICES (OLD FIRST) */
    const [invoices] = await conn.query(`
    SELECT invoice_no, pending_amount
    FROM invoices
    WHERE customer_mobile = ?
    AND pending_amount > 0
    AND is_cancelled = 0
    ORDER BY invoice_date ASC
    FOR UPDATE
    `,[mobile_no]);
    
    for(const inv of invoices){
    
      if(remaining <= 0) break;
    
      const pending = Number(inv.pending_amount);
    
      const payAmount = Math.min(remaining, pending);
    
      const newPending = pending - payAmount;
    
      /* ROUND FIX (VERY IMPORTANT) */
      const finalPending = Math.abs(newPending) < 0.5 ? 0 : newPending;
    
      /* UPDATE INVOICE */
      await conn.query(`
      UPDATE invoices
      SET 
        amount_paid = amount_paid + ?,
        pending_amount = ?,
        payment_status = ?,
        clearing_date = CASE WHEN ? = 0 THEN CURDATE() ELSE clearing_date END,
        remarks = CONCAT(
          IFNULL(remarks,''), 
          '\nPaid ₹', ?, 
          ' via Receipt ', ?, 
          ' (', ?, ') - Handled by JBJM AI & Cloud'
        )
      WHERE invoice_no = ?
      `,[
        payAmount,
        finalPending,
        finalPending === 0 ? "PAID" : "PARTIAL",
        finalPending,
        payAmount,        
        receiptNo,        
        account_type,     
        inv.invoice_no
      ]);
    
      /* INSERT PAYMENT ENTRY */
      await conn.query(`
        INSERT INTO invoice_payments
        (invoice_no, amount, payment_mode, payment_date)
        VALUES (?, ?, ?, CURDATE())
      `,[
        inv.invoice_no,
        payAmount,
        account_type
      ]);
    
      remaining -= payAmount;
    }
    
    /* ================= COMMIT ================= */
    
    await conn.commit();
    
    return res.json({
      success:true,
      receiptNo
    });
    
    }catch(err){
    
    await conn.rollback();
    console.error(err);
    
    return res.status(500).json({
      success:false,
      message:"Server error"
    });
    
    }finally{
    conn.release();
    }
    
    });

/* ======================================================
LIST RECEIPTS
GET /api/payment-in/list
====================================================== */

router.get("/list", async (req,res)=>{

    try{
    
    const { search="", from="", to="" } = req.query;
    
    let query = `
    SELECT id,receipt_no,receipt_date,account_type,party_name,amount
    FROM payment_in
    WHERE 1=1
    `;
    
    const params=[];
    
    /* SEARCH */
    
    if(search){
    
    query += `
    AND (
    party_name LIKE ?
    OR receipt_no LIKE ?
    )
    `;
    
    params.push(`%${search}%`,`%${search}%`);
    
    }
    
    /* DATE FILTER */
    
    if(from){
    query += ` AND receipt_date >= ?`;
    params.push(from);
    }
    
    if(to){
    query += ` AND receipt_date <= ?`;
    params.push(to);
    }
    
    /* ORDER */
    
    query += ` ORDER BY receipt_date DESC,id DESC`;
    
    const [rows] = await db.query(query,params);
    
    res.json({
    success:true,
    receipts:rows
    });
    
    }catch(err){
    
    console.error("List Receipt Error:",err);
    
    res.status(500).json({
    success:false,
    message:"Server error"
    });
    
    }
    
    });
    
/* ======================================================
VIEW RECEIPT
GET /api/payment-in/:receiptNo
====================================================== */

router.get("/:receiptNo", async(req,res)=>{

    try{
    
    const { receiptNo } = req.params;
    
    const [rows] = await db.query(
    
    `SELECT * FROM payment_in WHERE receipt_no=? LIMIT 1`,
    [receiptNo]
    
    );
    
    if(rows.length===0){
    
    return res.status(404).json({
    success:false,
    message:"Receipt not found"
    });
    
    }
    
    res.json({
    success:true,
    receipt:rows[0]
    });
    
    }catch(err){
    
    console.error("View Receipt Error:",err);
    
    res.status(500).json({
    success:false
    });
    
    }
    
    });




export default router;