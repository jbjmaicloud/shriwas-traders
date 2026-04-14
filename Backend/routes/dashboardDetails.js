import express from "express";
import { db } from "../db.js";

const router = express.Router();
/* =========================================================
   DASHBOARD DETAILS API
========================================================= */
router.get("/details", async (req,res)=>{

  const { type } = req.query;

  try{

    let query = "";

    switch(type){

    /* ================= NEW CUSTOMERS TODAY ================= */
    case "newCustomers":

    query = `
    SELECT
      i.invoice_no,
      c.customer_id,   
    
      c.customer_name,
      c.mobile_no AS customer_mobile,
      c.address,
    
      i.net_amount,
      DATE(i.invoice_date) AS invoice_date
    
    FROM invoices i
    
    JOIN customers c
      ON c.customer_id = i.customer_id  
    
    WHERE i.is_cancelled = 0
    AND DATE(i.invoice_date) = CURDATE()
    
    AND NOT EXISTS (
      SELECT 1
      FROM invoices x
      WHERE x.customer_id = i.customer_id   
      AND x.is_cancelled = 0
      AND DATE(x.invoice_date) < CURDATE()
    )
    
    ORDER BY i.invoice_date DESC
    `;
    break;


  /* ================= OVERDUE CUSTOMERS ================= */
case "overdueCustomers":

query = `
  SELECT 
    i.invoice_id,
    i.invoice_no,
    c.customer_name,
    c.mobile_no AS customer_mobile,
    c.address,
    i.net_amount,
    i.pending_amount,

    DATE_FORMAT(i.committed_date,'%d-%m-%Y') AS committed_date,

    DATEDIFF(CURDATE(), i.committed_date) AS days_overdue

  FROM invoices i

  INNER JOIN customers c
    ON i.customer_mobile = c.mobile_no

    WHERE 
    i.pending_amount > 0
    AND i.committed_date IS NOT NULL
    AND i.committed_date <> '0000-00-00'
    AND i.committed_date <= CURDATE()
    AND c.is_active = 1

ORDER BY 
  CASE 
    WHEN i.committed_date = CURDATE() THEN 0
    ELSE 1
  END,
  i.committed_date DESC
`;

break;

    /* ================= TOP CUSTOMERS ================= */
    case "topCustomers":

    query = `
      SELECT 
        c.customer_id,   -- ⭐ IMPORTANT (for edit)
    
        c.customer_name,
        c.mobile_no AS customer_mobile,
        c.address,
    
        COUNT(i.invoice_no) AS total_invoices,
    
        IFNULL(SUM(i.net_amount),0) AS total_purchase,
        IFNULL(SUM(i.pending_amount),0) AS total_pending,
    
        MAX(i.invoice_no) AS latest_invoice
    
      FROM customers c
    
      LEFT JOIN invoices i
        ON c.customer_id = i.customer_id   -- ✅ FIXED JOIN
    
      WHERE c.is_active = 1
    
      GROUP BY 
        c.customer_id,   -- ⭐ MUST
        c.customer_name,
        c.mobile_no,
        c.address
    
      ORDER BY total_purchase DESC
    
      LIMIT 20
    `;
    break;
/* ================= CUSTOMERS REPORT ================= */

case "customersReport": {

  const { search, fromDate, toDate } = req.query;
  
  let conditions = [];
  let values = [];
  
  if(search){
    conditions.push(`(
      c.customer_name LIKE ?
      OR c.mobile_no LIKE ?
    )`);

    const s = `%${search}%`;
    values.push(s,s);
  }
  
  if(fromDate && toDate){
    conditions.push(`DATE(i.invoice_date) BETWEEN ? AND ?`);
    values.push(fromDate,toDate);
  }
  
  const whereClause =
    conditions.length
    ? `AND ${conditions.join(" AND ")}`
    : "";
  
  query = `
  SELECT
    c.customer_id,
    c.customer_name,
    c.mobile_no AS customer_mobile,
    c.address,
    
    COUNT(DISTINCT i.invoice_no) AS total_invoices,
    IFNULL(SUM(i.net_amount),0) AS total_purchase,
    IFNULL(SUM(i.pending_amount),0) AS total_pending,
    
    (
      SELECT x.invoice_no
      FROM invoices x
      WHERE x.customer_id = c.customer_id
      AND x.is_cancelled = 0
      ORDER BY x.invoice_date DESC
      LIMIT 1
    ) AS latest_invoice
    
  FROM customers c
    
  LEFT JOIN invoices i
    ON c.customer_id = i.customer_id
    AND i.is_cancelled = 0
    
  WHERE c.is_active = 1
  ${whereClause}
    
  GROUP BY
    c.customer_id,
    c.customer_name,
    c.mobile_no,
    c.address
    
  ORDER BY total_purchase DESC
  `;
  
  const [rows] = await db.query(query,values);
  
  return res.json({
    success:true,
    rows
  });
}

   /* ================= TODAY SALES ================= */
case "todaySales":
  query = `
    SELECT 
      invoice_no,
      customer_name,
      net_amount,
      amount_paid,
      pending_amount,

      COALESCE(loading_charges,0) AS loading_charges,
      COALESCE(unloading_charges,0) AS unloading_charges,
      COALESCE(other_expenses,0) AS other_expenses,

      (
        COALESCE(loading_charges,0) +
        COALESCE(unloading_charges,0) +
        COALESCE(other_expenses,0)
      ) AS total_charges

    FROM invoices
    WHERE invoice_date >= CURDATE()
    AND invoice_date < CURDATE() + INTERVAL 1 DAY
    ORDER BY invoice_no DESC
  `;
break;



      /* ================= TODAY COLLECTION ================= */
      case "todayCollection":
        query = `
          SELECT 
            ip.invoice_no,
            i.customer_name,
            ip.amount,
            ip.payment_mode,
            ip.payment_date
          FROM invoice_payments ip
          LEFT JOIN invoices i 
            ON ip.invoice_no = i.invoice_no
          WHERE ip.payment_date >= CURDATE()
          AND ip.payment_date < CURDATE() + INTERVAL 1 DAY
          ORDER BY ip.payment_date DESC
        `;
      break;



    /* ================= AMOUNT RECEIVED TODAY ================= */
/* ================= AMOUNT RECEIVED TODAY ================= */

case "amountReceivedToday":

query = `


SELECT
  ip.invoice_no,
  i.customer_name,
  i.customer_address,
  ip.amount,
  ip.payment_mode,
  DATE_FORMAT(ip.payment_date,'%d-%m-%Y') AS payment_date,

  CASE
    WHEN DATE(i.invoice_date) = CURDATE()
    THEN 'NEW INVOICE'
    ELSE 'OLD INVOICE'
  END AS source

FROM invoice_payments ip

JOIN invoices i
ON ip.invoice_no = i.invoice_no

WHERE DATE(ip.payment_date) = CURDATE()
AND i.is_cancelled = 0

ORDER BY ip.payment_date DESC;
`;

break;

      /* ================= TODAY PENDING ================= */
      case "todayPending":
        query = `
          SELECT
            invoice_no,
            customer_name,
            net_amount,
            amount_paid,
            pending_amount
          FROM invoices
          WHERE pending_amount > 0
          AND invoice_date >= CURDATE()
          AND invoice_date < CURDATE() + INTERVAL 1 DAY
          ORDER BY invoice_date DESC
        `;
      break;


  /* ================= ALL PENDING INVOICES ================= */
/* ================= ALL PENDING INVOICES ================= */

case "allPending":

try {

const rowsQuery = `
SELECT
  invoice_no,
  customer_name,
  customer_mobile,
  customer_address,
  net_amount,
  pending_amount,
  DATE_FORMAT(committed_date,'%d-%m-%Y') AS committed_date
FROM invoices
WHERE pending_amount > 0
ORDER BY
  committed_date IS NULL,
  YEAR(committed_date),
  MONTH(committed_date),
  committed_date ASC
`;

const totalQuery = `
SELECT
  IFNULL(SUM(net_amount),0) AS totalNet,
  IFNULL(SUM(pending_amount),0) AS totalPending
FROM invoices
WHERE pending_amount > 0
`;

const [rows] = await db.query(rowsQuery);
const [totals] = await db.query(totalQuery);

return res.status(200).json({
  success: true,
  rows,
  totals:{
    net: totals[0].totalNet,
    pending: totals[0].totalPending
  }
});

} catch (error) {

console.error("All Pending API Error:", error);

return res.status(500).json({
  success:false,
  message:"Failed to load pending invoices"
});

}

break;

      /* ================= ACTIVE CUSTOMERS (LAST 30 DAYS) ================= */
      case "activeCustomers":
        query = `
          SELECT 
            customer_name,
            COUNT(*) total_orders,
            IFNULL(SUM(net_amount),0) total_amount,
            MAX(invoice_date) last_purchase_date
          FROM invoices
          WHERE invoice_date >= CURDATE() - INTERVAL 30 DAY
          GROUP BY customer_name
          ORDER BY total_orders DESC
        `;
      break;



      /* ================= ALL CUSTOMERS ================= */
      case "allCustomers":

      query = `
      SELECT 
        c.customer_id,   -- ⭐ IMPORTANT
      
        c.customer_name,
        c.mobile_no AS customer_mobile,
        c.address,
      
        COUNT(DISTINCT i.invoice_no) AS total_orders,
      
        IFNULL(SUM(
          CASE 
            WHEN i.is_cancelled = 0 THEN i.net_amount 
            ELSE 0 
          END
        ),0) AS total_purchase,
      
        (
          SELECT x.invoice_no
          FROM invoices x
          WHERE x.customer_id = c.customer_id   -- ✅ FIXED
            AND x.is_cancelled = 0
          ORDER BY x.invoice_date DESC
          LIMIT 1
        ) AS latest_invoice
      
      FROM customers c
      
      LEFT JOIN invoices i
        ON c.customer_id = i.customer_id   -- ✅ FIXED
      
      WHERE c.is_active = 1
      
      GROUP BY 
        c.customer_id,   -- ⭐ MUST
        c.customer_name,
        c.mobile_no,
        c.address
      
      ORDER BY total_purchase DESC;
      `;
      break;


    /* ================= OTHER CHARGES REPORT ================= */
case "otherCharges": {

  const conditions = [];
  const values = [];

  /* ================= SEARCH ================= */
  if (req.query.search?.trim()) {

    conditions.push(`
      (
        invoice_no LIKE ?
        OR customer_name LIKE ?
        OR customer_mobile LIKE ?
      )
    `);

    const s = `%${req.query.search.trim()}%`;
    values.push(s, s, s);
  }

  /* ================= DATE FILTER ================= */
  if (req.query.from) {
    conditions.push("DATE(invoice_date) >= ?");
    values.push(req.query.from);
  }

  if (req.query.to) {
    conditions.push("DATE(invoice_date) <= ?");
    values.push(req.query.to);
  }

  /* ================= DEFAULT = TODAY ================= */
  if (!req.query.search && !req.query.from && !req.query.to) {
    conditions.push("DATE(invoice_date) = CURDATE()");
  }

  const whereClause =
    conditions.length > 0
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

  query = `
    SELECT
      invoice_no,
      customer_name,
      customer_mobile,

      COALESCE(net_amount,0)        AS net_amount,
      COALESCE(loading_charges,0)   AS loading_charges,
      COALESCE(unloading_charges,0) AS unloading_charges,

      /* FIX COLUMN NAME HERE */
      COALESCE(other_expenses,0)    AS other_charges,

      DATE_FORMAT(invoice_date,'%d-%m-%Y') AS invoice_date

    FROM invoices
    ${whereClause}
    ORDER BY invoice_date DESC
  `;

  const [rows] = await db.query(query, values);

  return res.json({
    success: true,
    rows,
    count: rows.length
  });

}
break;
      /* ================= INVALID ================= */
      default:
        return res.json({
          success:false,
          message:"Invalid type"
        });
    }



    /* ================= EXECUTE QUERY ================= */
    const [rows] = await db.query(query);

    res.json({
      success:true,
      rows
    });

  }
  catch(err){
    console.error("Dashboard details error:",err);
    res.status(500).json({
      success:false,
      message:"Server error"
    });
  }

});





export default router;