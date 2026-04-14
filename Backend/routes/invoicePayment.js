import express from "express";
import { db } from "../db.js";


const router = express.Router();

/* ================= ADD PAYMENT ================= */
router.post("/add-payment", async (req,res)=>{

  const { invoiceNo, amount, paymentMode, remarks } = req.body;

  /* ================= VALIDATION ================= */

  if(!invoiceNo || amount == null)
    return res.json({ success:false, message:"Missing data" });

  const payAmount = Number(amount);

  if(isNaN(payAmount) || payAmount <= 0)
    return res.json({ success:false, message:"Invalid amount" });

  const conn = await db.getConnection();

  try{

    await conn.beginTransaction();

    /* ================= LOCK INVOICE ================= */

    const [rows] = await conn.query(
      "SELECT * FROM invoices WHERE invoice_no=? FOR UPDATE",
      [invoiceNo]
    );

    if(rows.length === 0){
      await conn.rollback();
      return res.json({ success:false, message:"Invoice not found" });
    }

    const invoice = rows[0];

    if(payAmount > invoice.pending_amount){
      await conn.rollback();
      return res.json({ success:false, message:"Amount exceeds pending" });
    }

    /* ================= GET CUSTOMER ID ================= */

    const [cust] = await conn.query(
      "SELECT customer_id FROM customers WHERE mobile_no=? LIMIT 1",
      [invoice.customer_mobile]
    );

    const customerId = cust.length ? cust[0].customer_id : null;

    /* ================= INSERT PAYMENT ================= */

    await conn.query(
      `INSERT INTO invoice_payments
       (
         invoice_no,
         customer_id,
         amount,
         payment_mode,
         remarks,
         payment_date
       )
       VALUES (?,?,?,?,?,CURDATE())`,
      [
        invoiceNo,
        customerId,
        payAmount,
        paymentMode || "CASH",
        remarks || null
      ]
    );

    /* ================= CALCULATE NEW TOTAL ================= */

    const newPaid =
      Number(invoice.amount_paid) + payAmount;

    const newPending =
      Math.max(
        0,
        Number(invoice.pending_amount) - payAmount
      );

    let status = "PENDING";
    let clearingDate = null;

    if(newPending === 0){
      status = "PAID";
      clearingDate = new Date()
        .toISOString()
        .slice(0,10);
    }
    else if(newPaid > 0){
      status = "PARTIAL";
    }

    /* ================= UPDATE INVOICE ================= */

    await conn.query(
      `UPDATE invoices
       SET
         amount_paid=?,
         pending_amount=?,
         payment_status=?,
         clearing_date=?
       WHERE invoice_no=?`,
      [
        newPaid,
        newPending,
        status,
        clearingDate,
        invoiceNo
      ]
    );

    /* ================= COMMIT ================= */

    await conn.commit();

    res.json({
      success:true,
      newPaid,
      newPending,
      status
    });

  }
  catch(err){

    await conn.rollback();

    console.error("Add Payment Error:",err);

    res.status(500).json({
      success:false,
      message:"Payment failed"
    });

  }
  finally{
    conn.release();
  }

});

export default router;