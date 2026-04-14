import express from "express";
import { db } from "../db.js";

const router = express.Router();

/* ======================================================
   GET ALL PRODUCTS
   GET /api/products
====================================================== */

router.get("/", async (req, res) => {
  try {

    const [rows] = await db.query(`
      SELECT
        product_id,
        product_name,
        price,
        retail_price,
        brand,
        size,
        uom,
        description,
        available_count
      FROM products
      WHERE is_active = 1
      ORDER BY product_name ASC
    `);

    return res.json(rows);

  } catch (err) {
    console.error("Product fetch error:", err);

    return res.status(500).json({
      success:false,
      message:"Failed to fetch products"
    });
  }
});


/* ======================================================
   SEARCH PRODUCTS
   GET /api/products/search?q=cement
====================================================== */

router.get("/search", async (req, res) => {

  try {

    let { q } = req.query;

    if(!q || !q.trim()){
      return res.json([]);
    }

    q = q.trim();

    const [rows] = await db.query(`
      SELECT
        product_id,
        product_name,
        price,
        brand,
        size,
        uom,
        description,
        available_count
      FROM products
      WHERE is_active = 1
      AND (
           product_name LIKE ?
        OR brand LIKE ?
        OR size LIKE ?
        OR description LIKE ?
      )
      ORDER BY product_name ASC
      LIMIT 50
    `,[
      `%${q}%`,
      `%${q}%`,
      `%${q}%`,
      `%${q}%`
    ]);

    return res.json(rows);

  } catch (err) {

    console.error("Product search error:", err);

    return res.status(500).json({
      success:false,
      message:"Search failed"
    });
  }
});


/* ======================================================
   GET LAST 50 PURCHASE BILLS
   GET /api/products/recent
====================================================== */

router.get("/recent", async (req,res)=>{
  try{

    const [rows] = await db.query(`
      SELECT
        purchase_id,
        bill_no,
        company_name,
        vehicle_no,
        other_expenses,
        bill_date,
        created_at
      FROM purchase_bills
      ORDER BY purchase_id DESC
      LIMIT 50
    `);

    return res.json({
      success:true,
      data:rows
    });

  }catch(err){

    console.error(err);

    return res.status(500).json({
      success:false
    });
  }
});


/* ======================================================
   CREATE PRODUCT
   POST /api/products/create
====================================================== */

router.post("/create", async (req,res)=>{
  try{

    let {
      product_name,
      brand,
      size,
      price,
      retail_price,
      uom,
      description
    } = req.body;


    /* ================= VALIDATION ================= */

    if(!product_name || !brand || !size){
      return res.status(400).json({
        success:false,
        message:"Product name, brand and size are required"
      });
    }


    /* ================= CLEAN DATA ================= */

    product_name = product_name.trim().toUpperCase();
    brand = brand.trim().toUpperCase();
    size = size.trim().toUpperCase();

    uom = uom?.trim() || null;
    description = description?.trim() || null;

    price = Number(price) || 0;
    retail_price = Number(retail_price) || 0;


    if(price < 0 || retail_price < 0){
      return res.status(400).json({
        success:false,
        message:"Invalid price values"
      });
    }


    /* ================= DUPLICATE CHECK ================= */

    const [exist] = await db.query(
      `SELECT product_id
       FROM products
       WHERE product_name = ?
       AND brand = ?
       AND size = ?
       AND is_active = 1
       LIMIT 1`,
      [product_name,brand,size]
    );

    if(exist.length > 0){
      return res.status(409).json({
        success:false,
        message:"Product already exists"
      });
    }


    /* ================= INSERT PRODUCT ================= */

    const [result] = await db.query(
      `INSERT INTO products
      (
        product_name,
        brand,
        size,
        price,
        retail_price,
        uom,
        description,
        available_count,
        is_active
      )
      VALUES (?,?,?,?,?,?,?,0,1)`,
      [
        product_name,
        brand,
        size,
        price,
        retail_price,
        uom,
        description
      ]
    );


    return res.status(201).json({
      success:true,
      message:"Product created successfully",
      id: result.insertId
    });

  }catch(err){

    console.error("Product create error:",err);

    if(err.code === "ER_DUP_ENTRY"){
      return res.status(409).json({
        success:false,
        message:"Duplicate product entry"
      });
    }

    return res.status(500).json({
      success:false,
      message:"Internal server error"
    });
  }
});


/* ======================================================
   UPDATE PRODUCT
   PUT /api/products/update/:id
====================================================== */

router.put("/update/:id", async (req,res)=>{
  try{

    const id = req.params.id;

    const {
      product_name,
      brand,
      size,
      price,
      retail_price,
      uom,
      description
    } = req.body;

    await db.query(
      `UPDATE products SET
        product_name=?,
        brand=?,
        size=?,
        price=?,
        retail_price=?,
        uom=?,
        description=?
      WHERE product_id=?`,
      [
        product_name,
        brand,
        size,
        price,
        retail_price,
        uom,
        description,
        id
      ]
    );

    return res.json({success:true});

  }catch(err){
    console.error(err);

    return res.status(500).json({
      success:false
    });
  }
});


/* ======================================================
   DELETE PRODUCT (SOFT DELETE)
   DELETE /api/products/delete/:id
====================================================== */

router.delete("/delete/:id", async (req,res)=>{
  try{

    const id = req.params.id;

    const [result] = await db.query(
      `UPDATE products 
       SET is_active = 0 
       WHERE product_id = ?`,
      [id]
    );

    if(result.affectedRows === 0){
      return res.json({
        success:false,
        message:"Product not found"
      });
    }

    return res.json({
      success:true,
      message:"Product deleted successfully"
    });

  }catch(err){

    console.error(err);

    return res.status(500).json({
      success:false,
      message:"Server error"
    });
  }
});


export default router;