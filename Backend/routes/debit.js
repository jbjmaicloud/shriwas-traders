import express from "express";
import { db } from "../db.js";

const router = express.Router();

/* ================= DEBIT (MONEY OUT) ================= */

router.get("/", async (req,res)=>{

try{

const { search="", from="", to="" } = req.query;

let where = [];
let params = [];

if(from){
where.push("date >= ?");
params.push(from);
}

if(to){
where.push("date <= ?");
params.push(to);
}

if(search){
where.push("(reference LIKE ? OR party_name LIKE ?)");
params.push(`%${search}%`,`%${search}%`);
}

const whereSQL = where.length ? `WHERE ${where.join(" AND ")}` : "";

const [rows] = await db.query(
    `
    SELECT
    date,
    type,
    reference,
    id,
    party_name,
    payment_mode,
    amount
    FROM (
    
    SELECT
    payment_date AS date,
    'PAYMENT OUT' AS type,
    payment_no AS reference,
    id,
    party_name,
    account_type AS payment_mode,
    amount
    FROM payment_out
    
    UNION ALL
    
    SELECT
    pb.bill_date AS date,
    'PURCHASE' AS type,
    pb.bill_no AS reference,
    pb.purchase_id AS id,
    pb.company_name AS party_name,
    'PURCHASE' AS payment_mode,
    (
    COALESCE(SUM(pi.total_amount),0) +
    COALESCE(pb.freight_charges,0) +
    COALESCE(pb.hamali_charges,0) +
    COALESCE(pb.other_expenses,0)
    ) AS amount
    FROM purchase_bills pb
    LEFT JOIN purchase_items pi
    ON pb.purchase_id = pi.purchase_id
    GROUP BY pb.purchase_id
    
    ) t
    
    ${whereSQL}
    
    ORDER BY date DESC
    `,
    params
    );

const total = rows.reduce((s,r)=>s + Number(r.amount),0);

res.json({
success:true,
total,
rows
});

}catch(err){

console.error(err);

res.status(500).json({
success:false
});

}

});

export default router;