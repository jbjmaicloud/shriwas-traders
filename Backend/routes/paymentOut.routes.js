import express from "express";
import { db } from "../db.js";

const router = express.Router();

/* =================================
   GENERATE PAYMENT NUMBER
================================= */

function generatePaymentNo(){

const now = new Date();

const pad = n => String(n).padStart(2,"0");

return "PAY" +
pad(now.getFullYear()%100) +
pad(now.getMonth()+1) +
pad(now.getDate()) +
pad(now.getHours()) +
pad(now.getMinutes()) +
pad(now.getSeconds());

}


/* =================================
   CREATE PAYMENT OUT
   POST /api/payment-out
================================= */

router.post("/", async (req,res)=>{

try{

   const {
      payment_date,
      account_type,
      reference_name,
      party_name,
      mobile_no,
      amount,
      remarks
      } = req.body;

      if(!party_name || !mobile_no || !amount){
         return res.status(400).json({
         success:false,
         message:"Party name, mobile and amount required"
         });
         }
         
         if(!/^[0-9]{10}$/.test(mobile_no)){
         return res.status(400).json({
         success:false,
         message:"Invalid mobile number"
         });
         }

const paymentNo = generatePaymentNo();

await db.query(
   `
   INSERT INTO payment_out
   (payment_no,payment_date,account_type,reference_name,party_name,mobile_no,amount,remarks)
   VALUES (?,?,?,?,?,?,?,?)
   `,
   [
   paymentNo,
   payment_date,
   account_type,
   reference_name || null,
   party_name,
   mobile_no,
   amount,
   remarks || null
   ]
   );

res.json({
success:true,
paymentNo
});

}catch(err){

console.error(err);

res.status(500).json({
success:false,
message:"Payment save failed"
});

}

});


/* =================================
   GET ALL PAYMENTS
   GET /api/payment-out
================================= */

router.get("/", async (req,res)=>{

try{

const [rows] = await db.query(
`
SELECT *
FROM payment_out
ORDER BY created_at DESC
`
);

res.json({
success:true,
payments:rows
});

}catch(err){

console.error(err);

res.status(500).json({
success:false
});

}

});

router.get("/list", async (req,res)=>{

    try{
    
    const { search="", from="", to="" } = req.query;
    
    let query = `
    SELECT *
    FROM payment_out
    WHERE 1=1
    `;
    
    const params = [];
    
    if(search){
    
    query += `
    AND (
    party_name LIKE ?
    OR payment_no LIKE ?
    )
    `;
    
    params.push(`%${search}%`,`%${search}%`);
    
    }
    
    if(from){
    
    query += ` AND payment_date >= ? `;
    params.push(from);
    
    }
    
    if(to){
    
    query += ` AND payment_date <= ? `;
    params.push(to);
    
    }
    
    /* IMPORTANT FIX */
    
    query += ` ORDER BY payment_date DESC, id DESC`;
    
    const [rows] = await db.query(query,params);
    
    res.json({
    success:true,
    payments:rows
    });
    
    }catch(err){
    
    console.log(err);
    
    res.status(500).json({
    success:false
    });
    
    }
    
    });


/* =================================
   GET SINGLE PAYMENT
   GET /api/payment-out/:paymentNo
================================= */

router.get("/:paymentNo", async (req,res)=>{

    try{
    
    const { paymentNo } = req.params;
    
    const [rows] = await db.query(
    `
    SELECT *
    FROM payment_out
    WHERE payment_no = ?
    `,
    [paymentNo]
    );
    
    if(rows.length === 0){
    
    return res.json({
    success:false
    });
    
    }
    
    res.json({
    success:true,
    payment:rows[0]
    });
    
    }catch(err){
    
    console.log(err);
    
    res.status(500).json({
    success:false
    });
    
    }
    
    });


export default router;