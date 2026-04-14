import express from "express";
import { db } from "../db.js";

const router = express.Router();

/* ================= CREDIT (MONEY IN) ================= */

router.get("/", async (req,res)=>{

try{

const { search="", from="", to="" } = req.query;

let where = [];
let params = [];

/* DATE FILTER */

if(from){
where.push("date >= ?");
params.push(from);
}

if(to){
where.push("date <= ?");
params.push(to);
}

/* SEARCH */

if(search){
where.push("(reference LIKE ? OR party_name LIKE ?)");
params.push(`%${search}%`,`%${search}%`);
}

const whereSQL = where.length ? `WHERE ${where.join(" AND ")}` : "";


const [rows] = await db.query(

    `
    SELECT
    date,
    reference,
    party_name,
    address,
    payment_mode,
    amount
    FROM (
    
    
    SELECT
    ip.payment_date AS date,
    ip.invoice_no AS reference,
    i.customer_name AS party_name,
    i.customer_address AS address,
    ip.payment_mode,
    ip.amount,
    ip.payment_id AS txn_id
  
  FROM invoice_payments ip
  JOIN invoices i ON i.invoice_no = ip.invoice_no
  
  WHERE 
(i.remarks IS NULL OR i.remarks NOT LIKE '%Handled by JBJM AI & Cloud%')
    
    
    UNION ALL
    
    
    SELECT
    pi.receipt_date AS date,
    pi.receipt_no AS reference,
    pi.party_name,
    NULL AS address,
    pi.account_type AS payment_mode,
    pi.amount,
    pi.id AS txn_id
    
    FROM payment_in pi
    
    ) t
    
    ${whereSQL}
    
    ORDER BY date DESC, txn_id DESC
    `,
    params
    );

/* ================= TOTAL ================= */

const total = rows.reduce((sum,r)=> sum + Number(r.amount || 0),0);

res.json({
success:true,
rows,
total
});

}catch(err){

console.error(err);

res.status(500).json({
success:false
});

}

});

export default router;