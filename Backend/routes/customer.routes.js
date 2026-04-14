import express from "express";
import { db } from "../db.js";

const router = express.Router();

/* ================= SEARCH CUSTOMER ================= */
/* ================= CUSTOMER SEARCH ================= */
router.get("/search", async (req, res) => {
  try {

    const term = (req.query.term || "").trim();

    if (term.length < 2) {
      return res.json({ success: true, customers: [] });
    }

    const [rows] = await db.query(`
      SELECT 
        customer_id,
        customer_name,
        mobile_no,
        address
      FROM customers
      WHERE is_active = 1
      AND (
        customer_name LIKE ?
        OR mobile_no LIKE ?
      )
      ORDER BY customer_name ASC
      LIMIT 10
    `, [`%${term}%`, `%${term}%`]);

    res.json({
      success: true,
      customers: rows
    });

  } catch (err) {
    console.error("Customer search error:", err);

    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

/* ================= CUSTOMER SEARCH ================= */
router.get("/customer/search", async (req, res) => {

  const { term = "" } = req.query;

  if (!term.trim()) {
    return res.json({ success: true, customers: [] });
  }

  try {

    const search = `%${term}%`;

    const [rows] = await db.query(`
      SELECT 
        customer_name,
        mobile_no,
        address
      FROM customers
      WHERE 
        customer_name LIKE ?
        OR mobile_no LIKE ?
      LIMIT 10
    `, [search, search]);

    res.json({
      success: true,
      customers: rows
    });

  } catch (err) {
    console.error("Customer search error:", err);

    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }

});


/* ================= UPDATE CUSTOMER ================= */
router.put("/update/:id", async (req,res)=>{

  const conn = await db.getConnection();

  try{

    const { id } = req.params;
    const { name, mobile, address } = req.body;

    if(!name || !mobile){
      return res.status(400).json({
        success:false,
        message:"Name and mobile required"
      });
    }

    await conn.beginTransaction();

    /* ================= CHECK DUPLICATE MOBILE ================= */
    const [existing] = await conn.query(
      `SELECT customer_id FROM customers 
       WHERE mobile_no=? AND customer_id!=?`,
      [mobile, id]
    );

    if(existing.length){
      throw new Error("Mobile number already exists");
    }

    /* ================= UPDATE CUSTOMER ================= */
    await conn.query(
      `UPDATE customers
       SET customer_name=?, mobile_no=?, address=?
       WHERE customer_id=?`,
      [name, mobile, address, id]
    );

    /* ================= 🔥 UPDATE INVOICES ALSO ================= */
    await conn.query(
      `UPDATE invoices
       SET 
         customer_name=?,
         customer_mobile=?,
         customer_address=?
       WHERE customer_id=?`,
      [name, mobile, address, id]
    );

    await conn.commit();

    res.json({
      success:true,
      message:"Customer & invoices updated successfully"
    });

  }catch(err){

    await conn.rollback();
    console.error(err);

    res.status(500).json({
      success:false,
      message: err.message
    });

  }finally{
    conn.release();
  }

});
export default router;