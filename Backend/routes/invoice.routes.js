import express from "express";
import { db } from "../db.js";

const router = express.Router();

router.post("/create", async (req,res)=>{

  const {
    invoiceNo,
    customer,
    cart,
    discountAmount = 0,
    payments = [],
    remarks = null,
    committedDate = null,
    clearingDate = null,
    vehicleNo = null,
    loadingCharges = 0,
    unloadingCharges = 0,
    otherExpenses = 0
  } = req.body;


  /* ================= BASIC VALIDATION ================= */

  if(!invoiceNo)
    return res.status(400).json({ success:false, message:"Invoice number missing" });

  if(!customer?.customer_name || !customer?.mobile_no)
    return res.status(400).json({ success:false, message:"Customer missing" });

  if(!Array.isArray(cart) || cart.length===0)
    return res.status(400).json({ success:false, message:"Cart empty" });

  const finalInvoiceNo = invoiceNo.startsWith("INV-")
    ? invoiceNo
    : "INV-"+invoiceNo;

  const conn = await db.getConnection();

  try{

    await conn.beginTransaction();


    let itemsTotal = 0;

    for(const item of cart){

      const qty = Number(item.qty);
      const rate = Number(item.price);

      if(!item.product_id || qty<=0 || rate<0)
        throw new Error("Invalid cart item");

      itemsTotal += qty * rate;
    }

    const extraCharges =
      Number(loadingCharges) +
      Number(unloadingCharges) +
      Number(otherExpenses);

    const totalAmount = itemsTotal + extraCharges;
    const discount = Number(discountAmount);

    if(discount > totalAmount)
      throw new Error("Discount exceeds total");

    const netAmount = totalAmount - discount;


    /* ================= CALCULATE TOTAL PAID ================= */

    const totalPaid = payments.reduce(
      (sum,p)=> sum + Number(p.amount || 0),
      0
    );

    const pending = Math.max(0, netAmount - totalPaid);

    /* ================= CLEARING DATE LOGIC ================= */

let finalClearingDate = clearingDate;

if(pending === 0){
  finalClearingDate = new Date().toISOString().split("T")[0];
}

    let paymentStatus="PENDING";

    if(pending===0)
      paymentStatus="PAID";

    else if(totalPaid>0)
      paymentStatus="PARTIAL";


    let customerId;

    const [existingCustomer] = await conn.query(
      `SELECT customer_id FROM customers WHERE mobile_no=? AND is_active=1`,
      [customer.mobile_no]
    );

    if(existingCustomer.length){
      customerId = existingCustomer[0].customer_id;
    }else{
      const [result] = await conn.query(
        `INSERT INTO customers (customer_name,mobile_no,address,is_active)
         VALUES (?,?,?,1)`,
        [
          customer.customer_name,
          customer.mobile_no,
          customer.address || null
        ]
      );
      customerId = result.insertId;
    }


     /* ================= INSERT INVOICE ================= */

    /* ================= INSERT INVOICE ================= */

    await conn.query(
      `INSERT INTO invoices
      (
        invoice_no,
        customer_id,   
        customer_name,
        customer_mobile,
        customer_address,
        vehicle_no,
        loading_charges,
        unloading_charges,
        other_expenses,
        invoice_date,
        committed_date,
        clearing_date,
        total_amount,
        discount_amount,
        net_amount,
        amount_paid,
        pending_amount,
        payment_status,
        payment_mode,
        upi_id,
        remarks,
        is_active
      )
      VALUES
      (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        finalInvoiceNo,
        customerId, // ⭐ ADD THIS
        customer.customer_name,
        customer.mobile_no,
        customer.address || null,
        vehicleNo,
        loadingCharges,
        unloadingCharges,
        otherExpenses,
        req.body.invoiceDate,
        committedDate,
        finalClearingDate,
        totalAmount,
        discount,
        netAmount,
        totalPaid,
        pending,
        paymentStatus,
        null,
        null,
        remarks
      ]
    );

    /* ================= INSERT PAYMENTS ================= */

    for (const p of payments) {

      const mode =
        (p.payment_mode || p.mode || p.paymentMode || "CASH")
          .toString()
          .toUpperCase();
    
     
      await conn.query(
        `INSERT INTO invoice_payments
         (
           invoice_no,
           amount,
           payment_mode,
           upi_id,
           payment_date
         )
         VALUES (?, ?, ?, ?, CURDATE())`,
        [
          finalInvoiceNo,
          p.amount,
          mode,
          p.upiId || null
        ]
      );
    
    
    
    
    
    }



    /* ================= ORDER DETAILS + STOCK OUT ================= */

    for(const item of cart){

      const qty  = parseFloat(Number(item.qty).toFixed(3));
      const rate = parseFloat(Number(item.price).toFixed(2));
      const itemTotal = parseFloat((qty * rate).toFixed(2));
    
      const [stock] = await conn.query(
        "SELECT available_count FROM products WHERE product_id=? FOR UPDATE",
        [item.product_id]
      );
    
      if(!stock.length)
        throw new Error(`Product not found (ID ${item.product_id})`);
    
      const available = parseFloat(stock[0].available_count);
    
      if(available + 0.0001 < qty)
        throw new Error(`Not enough stock for ${item.product_name}`);
    
      await conn.query(
        `INSERT INTO order_details
        (invoice_no,product_id,product_name,quantity,rate,total_amount,net_amount)
        VALUES (?,?,?,?,?,?,?)`,
        [
          finalInvoiceNo,
          item.product_id,
          item.product_name,
          qty,
          rate,
          itemTotal,
          itemTotal
        ]
      );
    
      await conn.query(
        `UPDATE products 
         SET available_count = ROUND(available_count - ?, 3)
         WHERE product_id=?`,
        [qty, item.product_id]
      );
    }

    /* ================= COMMIT ================= */

    await conn.commit();

    res.json({
      success:true,
      invoice_no:finalInvoiceNo
    });

  }catch(err){

    await conn.rollback();
    console.error("Invoice Error:",err);

    res.status(500).json({
      success:false,
      message:err.message
    });

  }finally{
    conn.release();
  }

});



router.get("/recent", async (req,res)=>{

  try{

    const { search="", fromDate="", toDate="" } = req.query;

    let where = [];
    let values = [];

    const searchText = search.trim();

    if(searchText){

      const cleanSearch = searchText.replace(/^INV-/i,"");

      where.push(`
        (
          i.invoice_no LIKE ?
          OR i.invoice_no LIKE ?
          OR LOWER(c.customer_name) LIKE LOWER(?)
          OR c.mobile_no LIKE ?
        )
      `);

      values.push(
        `%${searchText}%`,
        `%${cleanSearch}%`,
        `%${searchText}%`,
        `%${searchText}%`
      );
    }

    if(fromDate){
      where.push(`DATE(i.invoice_date) >= ?`);
      values.push(fromDate);
    }

    if(toDate){
      where.push(`DATE(i.invoice_date) <= ?`);
      values.push(toDate);
    }

    const whereSQL = where.length
      ? `WHERE ${where.join(" AND ")}`
      : "";

    // ✅ FIX ADDED HERE
    const limitSQL = searchText ? "" : "LIMIT 50";

    const [rows] = await db.query(`
  SELECT
    i.invoice_no,
    c.customer_name,
    c.mobile_no AS customer_mobile,
    i.invoice_date,
    i.net_amount,
    i.amount_paid,
    i.pending_amount,
    i.is_cancelled
  FROM invoices i
  JOIN customers c ON i.customer_id = c.customer_id
  ${whereSQL}
  ORDER BY i.invoice_id DESC
  ${limitSQL}
`, values);


    const cleanRows = rows.map(r => ({
      ...r,
      invoice_no: String(r.invoice_no).replace(/\s+/g,"").trim()
    }));

    res.json({
      success:true,
      invoices: cleanRows
    });

  }catch(err){

    console.error("Recent Invoice Error:",err);

    res.status(500).json({
      success:false,
      error:err.message
    });

  }

});

/* ================= MANUAL PENDING ENTRY (WITH DUMMY ITEM) ================= */
router.post("/pending-entry", async (req, res) => {

  const {
    invoiceNo,
    customer,
    pendingAmount,
    invoiceDate,
    committedDate,   
    vehicleNo = null
  } = req.body;

  if (!invoiceNo || !customer?.customer_name || !customer?.mobile_no) {
    return res.status(400).json({ success: false, message: "Required fields missing" });
  }

  if (!pendingAmount || pendingAmount <= 0) {
    return res.status(400).json({ success: false, message: "Enter valid pending amount" });
  }

  const finalInvoiceNo = invoiceNo.startsWith("INV-")
    ? invoiceNo
    : "INV-" + invoiceNo;

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    /* ================= CUSTOMER ================= */

    let customerId;

    const [existing] = await conn.query(
      `SELECT customer_id FROM customers WHERE mobile_no=? AND is_active=1`,
      [customer.mobile_no]
    );

    if (existing.length) {
      customerId = existing[0].customer_id;
    } else {
      const [result] = await conn.query(
        `INSERT INTO customers (customer_name,mobile_no,address,is_active)
         VALUES (?,?,?,1)`,
        [
          customer.customer_name,
          customer.mobile_no,
           null
        ]
      );
      customerId = result.insertId;
    }

    /* ================= INSERT INVOICE ================= */

    await conn.query(
      `INSERT INTO invoices
      (
        invoice_no,
        customer_id,
        customer_name,
        customer_mobile,
        customer_address,
        vehicle_no,
        loading_charges,
        unloading_charges,
        other_expenses,
        invoice_date,
        committed_date,
        clearing_date,
        total_amount,
        discount_amount,
        net_amount,
        amount_paid,
        pending_amount,
        payment_status,
        payment_mode,
        upi_id,
        remarks,
        is_active
      )
      VALUES
      (?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?, NULL, 0, 0, ?, 0, ?, 'PENDING', NULL, NULL, 'Manual Pending Entry', 1)`,
      [
        finalInvoiceNo,
        customerId,
        customer.customer_name,
        customer.mobile_no,
        null,
        null,
        invoiceDate,
        committedDate,
        pendingAmount,   
        pendingAmount    
      ]
    );

    /* ================= ADD DUMMY PRODUCT ================= */

    await conn.query(
      `INSERT INTO order_details
      (invoice_no, product_id, product_name, quantity, rate, total_amount, net_amount)
      VALUES (?, 9999, 'Pending Form', 0, 0, 0, 0)`,
      [finalInvoiceNo]
    );

    await conn.commit();

    res.json({
      success: true,
      invoice_no: finalInvoiceNo
    });

  } catch (err) {
    await conn.rollback();
    console.error("Pending Entry Error:", err);

    res.status(500).json({
      success: false,
      message: err.message
    });

  } finally {
    conn.release();
  }
});



router.get("/cancelled", async (req,res)=>{

  try{
  
  const { search="", fromDate="", toDate="" } = req.query;
  
  let where = [`i.is_cancelled = 1`];
  let values = [];
  
  if(search){
  
  where.push(`
  (
    i.invoice_no LIKE ?
    OR c.customer_name LIKE ?
    OR c.mobile_no LIKE ?
  )
  `);
  
  const s = `%${search}%`;
  values.push(s,s,s);
  }
  
  if(fromDate){
  where.push(`DATE(i.invoice_date) >= ?`);
  values.push(fromDate);
  }
  
  if(toDate){
  where.push(`DATE(i.invoice_date) <= ?`);
  values.push(toDate);
  }
  
  const whereSQL = `WHERE ${where.join(" AND ")}`;
  
  const [rows] = await db.query(`
  SELECT
    i.invoice_no,
    c.customer_name,
    c.mobile_no AS customer_mobile,
    i.invoice_date,
    i.net_amount,
    i.amount_paid,
    i.pending_amount
  FROM invoices i
  JOIN customers c ON i.customer_id = c.customer_id
  ${whereSQL}
  ORDER BY i.invoice_date DESC
  `,values);
  
  res.json({
    success:true,
    invoices:rows
  });
  
  }catch(err){
  
  console.error("Cancelled invoices error:",err);
  
  res.status(500).json({
    success:false
  });
  
  }
  
});

router.get("/search/:q", async (req,res)=>{
  try{

    const search = req.params.q.trim();
    const cleanSearch = search.replace(/^INV-/i,"");

    const [rows] = await db.query(`
      SELECT 
        i.invoice_no,
        c.customer_name,
        c.mobile_no AS customer_mobile
      FROM invoices i
      JOIN customers c ON i.customer_id = c.customer_id
      WHERE
        i.invoice_no LIKE ?
        OR i.invoice_no LIKE ?
        OR LOWER(c.customer_name) LIKE LOWER(?)
        OR c.mobile_no LIKE ?
      ORDER BY i.invoice_id DESC
      LIMIT 10
    `,[
      `%${search}%`,      // INV-26031
      `%${cleanSearch}%`, // 26031
      `${search}%`,       // name starts
      `${search}%`        // mobile starts
    ]);

    res.json({
      success:true,
      results:rows
    });

  }catch(err){

    console.error("Invoice search error:",err);

    res.status(500).json({
      success:false
    });

  }
});


router.get("/:invoiceNo", async (req, res) => {

  let { invoiceNo } = req.params;

  if (!invoiceNo.startsWith("INV-")) {
    invoiceNo = "INV-" + invoiceNo;
  }

  try {

    /* ================= INVOICE ================= */

   /* ================= INVOICE ================= */

const [[invoice]] = await db.query(
  `SELECT 
    i.*,
    c.customer_name,
    c.mobile_no,
    c.address
  FROM invoices i
  JOIN customers c ON i.customer_id = c.customer_id
  WHERE i.invoice_no = ?`,
  [invoiceNo]
);

    if (!invoice)
      return res.json({ success:false });


    /* ================= ITEMS ================= */

    const [items] = await db.query(

      `SELECT
        od.product_id,
        od.product_name,
        p.size,
        p.uom,
        od.quantity,
        od.rate,
        od.total_amount
      FROM order_details od

      LEFT JOIN products p
      ON od.product_id = p.product_id

      WHERE od.invoice_no = ?`,

      [invoiceNo]

    );


    /* ================= PAYMENTS ================= */

    const [payments] = await db.query(

      `SELECT *
       FROM invoice_payments
       WHERE invoice_no = ?
       ORDER BY payment_date ASC`,

      [invoiceNo]

    );


    /* ================= RESPONSE ================= */

    res.json({
      success:true,
      invoice,
      items,
      payments
    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      success:false
    });

  }
});

// GET /api/invoice/pending/:mobile

router.get("/pending/:mobile", async (req,res)=>{
  try{

    const { mobile } = req.params;

    const [rows] = await db.query(
      `
      SELECT
        i.invoice_no,
        i.invoice_date,
        i.net_amount,
        i.pending_amount
      FROM invoices i
      JOIN customers c ON i.customer_id = c.customer_id
      WHERE c.mobile_no = ?
      AND i.pending_amount > 0
      AND i.is_cancelled = 0
      ORDER BY i.invoice_date DESC
      `,
      [mobile]
    );

    res.json({
      success:true,
      rows
    });

  }catch(err){
    console.error(err);
    res.status(500).json({ success:false });
  }
});
/* =====================================================
   CANCEL INVOICE + RESTORE STOCK
===================================================== */

router.post("/cancel/:invoiceNo", async (req,res)=>{

  const conn = await db.getConnection();

  try{

    let { invoiceNo } = req.params;

    if(!invoiceNo.startsWith("INV-")){
      invoiceNo = "INV-" + invoiceNo;
    }

    await conn.beginTransaction();


    /* ================= CHECK INVOICE ================= */

    const [[invoice]] = await conn.query(
      `SELECT invoice_no, is_cancelled
       FROM invoices
       WHERE invoice_no = ?
       FOR UPDATE`,
      [invoiceNo]
    );

    if(!invoice){
      throw new Error("Invoice not found");
    }

    if(invoice.is_cancelled){
      throw new Error("Invoice already cancelled");
    }


    /* ================= GET SOLD ITEMS ================= */

    const [items] = await conn.query(
      `SELECT product_id, quantity
       FROM order_details
       WHERE invoice_no = ?`,
      [invoiceNo]
    );


    /* ================= RESTORE STOCK ================= */

    for(const item of items){

      await conn.query(
        `UPDATE products
         SET available_count = ROUND(available_count + ?, 3)
         WHERE product_id = ?`,
        [parseFloat(item.quantity), item.product_id]
      );

    }


    /* ================= DELETE PAYMENT HISTORY ================= */

    await conn.query(
      `DELETE FROM invoice_payments
       WHERE invoice_no = ?`,
      [invoiceNo]
    );


    /* ================= RESET INVOICE FINANCIAL DATA ================= */

    await conn.query(
      `UPDATE invoices
       SET
         total_amount = 0,
         discount_amount = 0,
         net_amount = 0,
         amount_paid = 0,
         pending_amount = 0,

         loading_charges = 0,
         unloading_charges = 0,
         other_expenses = 0,

         committed_date = NULL,
         clearing_date = NULL,

         payment_status = 'CANCELLED',

         is_cancelled = 1,
         cancelled_at = NOW()

       WHERE invoice_no = ?`,
      [invoiceNo]
    );


    /* ================= COMMIT ================= */

    await conn.commit();

    res.json({
      success:true,
      message:"Invoice cancelled and stock restored successfully"
    });

  }
  catch(err){

    await conn.rollback();

    console.error("Cancel Invoice Error:",err);

    res.status(500).json({
      success:false,
      message: err.message || "Cancel invoice failed"
    });

  }
  finally{

    conn.release();

  }

});
export default router;