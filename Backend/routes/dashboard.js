import express from "express";
import { db } from "../db.js";

const router = express.Router();


/* ================= SALES COLLECTION LIST ================= */
router.get("/sales-collection", async (req,res)=>{
  try{

    const { search, from, to } = req.query;

    let conditions = [];
    let values = [];

    /* ================= SEARCH ================= */
    if(search){

      conditions.push(`
        (
          invoice_no LIKE ?
          OR customer_name LIKE ?
          OR customer_mobile LIKE ?
        )
      `);

      const s = `%${search}%`;
      values.push(s,s,s);

    }

    /* ================= DATE FILTER ================= */
    if(from && to){

      conditions.push(`DATE(invoice_date) BETWEEN ? AND ?`);
      values.push(from,to);

    }
    else if(!search){
      /* DEFAULT TODAY WHEN NO SEARCH */
      conditions.push(`DATE(invoice_date) = CURDATE()`);
    }

    const whereClause =
      conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";



    /* ================= QUERY ================= */
    const [rows] = await db.query(
      `
      SELECT
        invoice_no,
        customer_name,
        customer_address,

        net_amount,
        amount_paid,
        pending_amount,

        IFNULL(loading_charges,0)  AS loading_charges,
        IFNULL(unloading_charges,0) AS unloading_charges,
        IFNULL(other_expenses,0) AS other_charges,

        (
          IFNULL(loading_charges,0)
          + IFNULL(unloading_charges,0)
          + IFNULL(other_expenses,0)
        ) AS total_other_charges,

        invoice_date

      FROM invoices
      ${whereClause}

      ORDER BY invoice_date DESC, invoice_no DESC
      `,
      values
    );



    /* ================= RESPONSE ================= */
    return res.json({
      success:true,
      count: rows.length,
      rows
    });

  }catch(err){

    console.error("Sales collection fetch error:",err);

    return res.status(500).json({
      success:false,
      message:"Failed to fetch sales collection"
    });

  }
});

/* ================= DASHBOARD STATS ================= */
router.get("/stats", async (req,res)=>{
  try{

    /* TODAY DATE */
    const [today] = await db.query(
      `SELECT CURDATE() as today`
    );
    const date = today[0].today;


    /* ================= TODAY SALES ================= */
    const [sales] = await db.query(
      `
      SELECT IFNULL(SUM(net_amount),0) total
      FROM invoices
      WHERE invoice_date = ?
      `,
      [date]
    );


    /* ================= TODAY COLLECTION ================= */
    /* ================= TODAY COLLECTION ================= */

const [collection] = await db.query(`
SELECT
IFNULL(SUM(ip.amount),0) AS total
FROM invoice_payments ip
JOIN invoices i
ON ip.invoice_no = i.invoice_no
WHERE DATE(ip.payment_date) = CURDATE()
AND i.is_cancelled = 0
`);


    /* ================= TODAY PENDING ================= */
    const [pending] = await db.query(
      `
      SELECT IFNULL(SUM(pending_amount),0) total
      FROM invoices
      WHERE invoice_date = ?
      `,
      [date]
    );


    /* ================= TOTAL PENDING ================= */
const [totalPending] = await db.query(`
SELECT IFNULL(SUM(pending_amount),0) total
FROM invoices
WHERE pending_amount > 0
`);


/* ================= TODAY OTHER CHARGES ================= */
const [todayOtherCharges] = await db.query(
  `
  SELECT 
    IFNULL(
      SUM(
        IFNULL(loading_charges,0) +
        IFNULL(unloading_charges,0) +
        IFNULL(other_expenses,0)
      ),0
    ) AS total
  FROM invoices
  WHERE invoice_date = ?
  `,
  [date]
);


    /* ================= TOTAL CUSTOMERS ================= */
    const [totalCustomers] = await db.query(
      `
      SELECT COUNT(*) total
      FROM customers
      `
    );


    /* ================= ACTIVE CUSTOMERS ================= */
    const [activeCustomers] = await db.query(
      `
      SELECT COUNT(*) total
      FROM customers
      WHERE is_active = 1
      `
    );


    /* ================= NEW CUSTOMERS TODAY ================= */
const [newCustomers] = await db.query(`
SELECT COUNT(*) AS total
FROM (
  SELECT i.customer_mobile
  FROM invoices i
  WHERE i.is_cancelled = 0
  GROUP BY i.customer_mobile
  HAVING DATE(MIN(i.invoice_date)) = CURDATE()
) t
`);


    /* ================= TOP CUSTOMERS ================= */
    const [topCustomers] = await db.query(
      `
      SELECT COUNT(*) total
      FROM (
        SELECT customer_mobile
        FROM invoices
        GROUP BY customer_mobile
        ORDER BY SUM(net_amount) DESC
        LIMIT 10
      ) t
      `
    );


    /* ================= OVERDUE CUSTOMERS COUNT ================= */
const [overdueCustomers] = await db.query(`
SELECT COUNT(*) AS total
FROM invoices i
WHERE 
    i.pending_amount > 0
    AND i.committed_date IS NOT NULL
    AND i.committed_date <> '0000-00-00'
    AND i.committed_date < CURDATE()
    AND i.is_cancelled = 0;
`);


    /* ================= RESPONSE ================= */
    res.json({
      success:true,
      data:{
        todaySales: sales[0].total,
        todayCollection: collection[0].total,
        todayPending: pending[0].total,
        totalPending: totalPending[0].total,
        amountReceivedToday: collection[0].total,

        totalCustomers: totalCustomers[0].total,
        activeCustomers: activeCustomers[0].total,
        newCustomersToday: newCustomers[0].total,
        topCustomers: topCustomers[0].total,
        todayOtherCharges: todayOtherCharges[0].total,
        overdueCustomers: overdueCustomers[0].total
      }
    });

  }catch(err){
    console.error(err);
    res.status(500).json({
      success:false,
      message:"Dashboard fetch error"
    });
  }
});

/* ================= STOCK LIST ================= */
router.get("/stock", async (req, res) => {
  try {

    const [rows] = await db.query(`
      SELECT
        product_id,
        product_name,
        product_display_name,
        brand,
        size,
        available_count
      FROM products
      WHERE is_active = 1
      ORDER BY product_name ASC
    `);

    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows
    });

  } catch (err) {
    console.error("Stock fetch error:", err);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch stock data"
    });
  }
});




/* ================= LOW STOCK ================= */
/* ================= LOW STOCK ================= */
router.get("/low-stock", async (req, res) => {
  try {

    const [rows] = await db.query(`
      SELECT
        product_id,
        product_name,
        brand,
        size,
        uom,
        available_count
      FROM products
      WHERE is_active = 1
      AND (
            (product_id BETWEEN 1 AND 21 AND available_count < 100)
         OR (product_id BETWEEN 22 AND 28 AND available_count < 50)
         OR (product_id > 28 AND available_count < 10)
      )
      ORDER BY available_count ASC
    `);

    const [countResult] = await db.query(`
      SELECT COUNT(*) AS total
      FROM products
      WHERE is_active = 1
      AND (
            (product_id BETWEEN 1 AND 21 AND available_count < 100)
         OR (product_id BETWEEN 22 AND 28 AND available_count < 50)
         OR (product_id > 28 AND available_count < 10)
      )
    `);

    return res.json({
      success: true,
      count: countResult[0].total,
      data: rows
    });

  } catch (err) {

    console.error("Low stock fetch error:", err);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch low stock data"
    });

  }
});
export default router;
