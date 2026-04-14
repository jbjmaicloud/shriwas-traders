import express from "express";
import { db } from "../db.js";

const router = express.Router();

/* =====================================================
   CREATE PURCHASE BILL + STOCK IN
===================================================== */

router.post("/create", async (req, res) => {

  const conn = await db.getConnection();

  try {

    const {
      companyName,
      billNo,
      vehicleNo = null,
      date,
      freightCharges = 0,
      hamaliCharges = 0,
      otherExpenses = 0,
      remarks = null,
      items = []
    } = req.body;

    /* ================= VALIDATION ================= */

    if (!companyName || !billNo)
      return res.status(400).json({
        success:false,
        message:"Company name and bill number are required"
      });

    if (!Array.isArray(items) || items.length === 0)
      return res.status(400).json({
        success:false,
        message:"At least one item is required"
      });

      const getLocalDate = () => {
        const d = new Date();
        return d.getFullYear() + "-" +
          String(d.getMonth()+1).padStart(2,"0") + "-" +
          String(d.getDate()).padStart(2,"0");
      };
      
      const finalDate = date || getLocalDate();
    await conn.beginTransaction();

    /* ================= INSERT PURCHASE BILL ================= */

    const [billResult] = await conn.query(
      `INSERT INTO purchase_bills
      (
      company_name,
      bill_no,
      vehicle_no,
      bill_date,
      freight_charges,
      hamali_charges,
      other_expenses,
      remarks
      )
      VALUES (?,?,?,?,?,?,?,?)`,
      [
      companyName,
      billNo,
      vehicleNo,
      finalDate,
      Number(freightCharges) || 0,
      Number(hamaliCharges) || 0,
      Number(otherExpenses) || 0,
      remarks
      ]
      );

    const purchaseId = billResult.insertId;

    /* ================= INSERT ITEMS ================= */

    for (const item of items) {

      const productId = Number(item.product_id);
      const qty = Number(item.quantity);
      const rate = Number(item.rate);

      /* ✅ ALLOW RATE = 0 */
  if (!productId || qty <= 0 || rate < 0)
  throw new Error("Invalid item data");

      const amount = qty * rate;

      await conn.query(
        `INSERT INTO purchase_items
        (
          purchase_id,
          product_id,
          quantity,
          purchase_price,
          total_amount
        )
        VALUES (?,?,?,?,?)`,
        [
          purchaseId,
          productId,
          qty,
          rate,
          amount
        ]
      );

      /* ================= UPDATE PRODUCT STOCK ================= */

      await conn.query(
        `UPDATE products
         SET available_count = available_count + ?
         WHERE product_id = ?`,
        [qty, productId]
      );
    }

    await conn.commit();

    res.status(200).json({
      success:true,
      message:"Purchase bill saved successfully",
      purchaseId
    });

  } catch (err) {

    await conn.rollback();

    console.error("Purchase Error:", err);

    res.status(500).json({
      success:false,
      message: err.message || "Purchase save failed"
    });

  } finally {

    conn.release();

  }

});

/* =====================================================
   GET ALL PURCHASE BILLS
===================================================== */
/* =====================================================
   LIST + SEARCH + DATE FILTER PURCHASE BILLS
===================================================== */
router.get("/list", async (req, res) => {
  try {
    let { q, from, to, limit } = req.query;

    // sanitize inputs
    q = q ? q.trim() : "";
    limit = limit ? Number(limit) : null;

    let sql = `
      SELECT 
        pb.purchase_id,
        pb.company_name,
        pb.bill_no,
        pb.vehicle_no,
        pb.bill_date,

        COALESCE(SUM(pi.total_amount), 0) AS total_amount

      FROM purchase_bills pb
      LEFT JOIN purchase_items pi
        ON pb.purchase_id = pi.purchase_id

      WHERE 1=1
    `;

    const params = [];

    /* 🔎 SEARCH */
    if (q) {
      sql += ` AND (pb.bill_no LIKE ? OR pb.company_name LIKE ?)`;
      params.push(`%${q}%`, `%${q}%`);
    }

    /* 📅 FROM DATE */
    if (from) {
      sql += ` AND pb.bill_date >= ?`;
      params.push(from);
    }

    /* 📅 TO DATE */
    if (to) {
      sql += ` AND pb.bill_date <= ?`;
      params.push(to);
    }

    /* 🧠 GROUPING (MANDATORY FOR SUM) */
    sql += ` GROUP BY pb.purchase_id`;

    /* 🔽 ORDER */
    sql += ` ORDER BY pb.purchase_id DESC`;

    /* 📉 LIMIT */
    if (!q && !from && !to) {
      sql += ` LIMIT 50`;
    } else if (limit) {
      sql += ` LIMIT ?`;
      params.push(limit);
    }

    const [rows] = await db.query(sql, params);

    /* 🔢 GRAND TOTAL (SERVER SIDE - BEST PRACTICE) */
    const grandTotal = rows.reduce(
      (sum, row) => sum + Number(row.total_amount || 0),
      0
    );

    res.json({
      success: true,
      count: rows.length,
      grandTotal, // 🔥 extra (very useful for UI)
      bills: rows
    });

  } catch (err) {
    console.error("Purchase List Error:", err);

    res.status(500).json({
      success: false,
      message: "Failed to fetch purchase bills"
    });
  }
});

/* ================= SEARCH PURCHASE ================= */
router.get("/search", async (req, res) => {

  try {

    const q = (req.query.q || "").trim();

    if(!q)
      return res.json([]);

    const [rows] = await db.query(
      `
      SELECT
        product_id,
        product_name,
        brand,
        size,
        uom,
        price,
        available_count
      FROM products
      WHERE is_active = 1
      AND (
           product_name LIKE ?
        OR size LIKE ?
      )
      ORDER BY product_name ASC
      LIMIT 50
      `,
      [
        `%${q}%`,
        `%${q}%`
      ]
    );

    res.json(rows);

  } catch(err) {

    console.error("Product search error:",err);

    res.status(500).json({
      success:false,
      message:"Search failed"
    });

  }

});

  /* ================= SEARCH COMPANY ================= */

router.get("/companies/search", async (req,res)=>{
  try{

    const q = req.query.q || "";

    const [rows] = await db.query(
      `SELECT DISTINCT company_name
       FROM purchase_bills
       WHERE company_name LIKE ?
       ORDER BY company_name
       LIMIT 10`,
      [`%${q}%`]
    );

    res.json(rows);

  }catch(err){
    console.error(err);
    res.status(500).json([]);
  }
});


/* =====================================================
   VIEW SINGLE PURCHASE BILL
===================================================== */
router.get("/:id", async (req,res)=>{
  try{

    const id = req.params.id;

    const [[bill]] = await db.query(
      "SELECT * FROM purchase_bills WHERE purchase_id=?",
      [id]
    );

    if(!bill)
      return res.json({ success:false });

    const [items] = await db.query(
      `
      SELECT
        pi.purchase_id,
        pi.product_id,
        pi.quantity,
        pi.purchase_price,
        pi.total_amount,

        p.product_name,
        p.size,
        p.uom

      FROM purchase_items pi
      JOIN products p
      ON p.product_id = pi.product_id

      WHERE pi.purchase_id = ?
      `,
      [id]
    );

    res.json({
      success:true,
      bill,
      items
    });

  }catch(err){
    console.error("Purchase View Error:",err);
    res.status(500).json({ success:false });
  }
});

router.put("/update/:id", async (req,res)=>{

  const conn = await db.getConnection();

  try{

    const purchaseId = Number(req.params.id);

    const {
      companyName,
      vehicleNo = null,
      date,
      freightCharges = 0,
      hamaliCharges = 0,
      otherExpenses = 0,
      remarks = null,
      items = []
    } = req.body;

    /* ================= VALIDATION ================= */

    if(!purchaseId){
      return res.status(400).json({
        success:false,
        message:"Invalid purchase ID"
      });
    }

    if(!companyName || !items.length){
      return res.status(400).json({
        success:false,
        message:"Company and items required"
      });
    }

    await conn.beginTransaction();

    /* ================= LOCK OLD ITEMS ================= */

    const [oldItems] = await conn.query(
      `SELECT product_id, quantity 
       FROM purchase_items 
       WHERE purchase_id=? FOR UPDATE`,
      [purchaseId]
    );

    /* ================= REVERSE OLD STOCK ================= */

    for(const item of oldItems){
      await conn.query(
        `UPDATE products
         SET available_count = available_count - ?
         WHERE product_id=?`,
        [item.quantity, item.product_id]
      );
    }

    /* ================= DELETE OLD ITEMS ================= */

    await conn.query(
      `DELETE FROM purchase_items WHERE purchase_id=?`,
      [purchaseId]
    );

    /* ================= UPDATE BILL ================= */

   /* ================= UPDATE BILL ================= */

await conn.query(
  `UPDATE purchase_bills
   SET
     company_name=?,
     vehicle_no=?,
     bill_date=?,
     freight_charges=?,
     hamali_charges=?,
     other_expenses=?,
     remarks=?
   WHERE purchase_id=?`,
  [
    companyName,
    vehicleNo,
    date || getLocalDate(), // ✅ FIXED
    Number(freightCharges) || 0,
    Number(hamaliCharges) || 0,
    Number(otherExpenses) || 0,
    remarks,
    purchaseId
  ]
);

    /* ================= INSERT NEW ITEMS + STOCK ================= */

    for(const item of items){

      const productId = Number(item.product_id);
      const qty = Number(item.quantity);
      const rate = Number(item.rate);

      if(!productId || qty <= 0 || rate < 0){
        throw new Error("Invalid item data");
      }

      const amount = qty * rate;

      /* INSERT ITEM */
      await conn.query(
        `INSERT INTO purchase_items
         (purchase_id, product_id, quantity, purchase_price, total_amount)
         VALUES (?,?,?,?,?)`,
        [purchaseId, productId, qty, rate, amount]
      );

      /* ADD STOCK */
      await conn.query(
        `UPDATE products
         SET available_count = available_count + ?
         WHERE product_id=?`,
        [qty, productId]
      );
    }

    await conn.commit();

    res.json({
      success:true,
      message:"Purchase updated successfully"
    });

  }catch(err){

    await conn.rollback();

    console.error("Purchase Update Error:",err);

    res.status(500).json({
      success:false,
      message: err.message || "Update failed"
    });

  }finally{
    conn.release();
  }

});

export default router;