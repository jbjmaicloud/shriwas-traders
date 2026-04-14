import express from "express";
import cors from "cors";
import { db } from "./db.js";

/* ================= ROUTES ================= */
import productRoutes from "./routes/products.js";
import invoiceRoutes from "./routes/invoice.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import customerRoutes from "./routes/customer.routes.js";
import invoicePaymentRoutes from "./routes/invoicePayment.js";
import dashboardRoutes from "./routes/dashboard.js";
import dashboardDetails from "./routes/dashboardDetails.js";
import purchaseRoutes from "./routes/purchase.routes.js"; 
import paymentOutRoutes from "./routes/paymentOut.routes.js";
import receiptRoutes from "./routes/receipt.routes.js";
import creditRoutes from "./routes/credit.js";
import debitRoutes from "./routes/debit.js";

const app = express();

/* ================= CORS ================= */
app.use(cors({
  origin: [
    "http://localhost:5173",
    "https://api.mahayashada.org"   // optional production domain
  ],
  methods:["GET","POST","PUT","DELETE","OPTIONS"],
  credentials:true
}));

/* ================= MIDDLEWARE ================= */
app.use(express.json());

/* ================= DB TEST ================= */
app.get("/test-db", async (req,res)=>{
  try{
    await db.query("SELECT 1");
    res.json({
      status:"success",
      message:"Database connected successfully"
    });
  }catch(err){
    console.error("DB Error:",err);
    res.status(500).json({
      status:"error",
      message:"Database connection failed"
    });
  }
});

/* ================= API ROUTES ================= */
app.use("/api/products", productRoutes);
app.use("/api/invoice", invoiceRoutes);
app.use("/api/invoice", invoicePaymentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/dashboard", dashboardDetails);
app.use("/api/payment-out", paymentOutRoutes);
app.use("/api/payment-in", receiptRoutes);
app.use("/api/daybook/credit", creditRoutes);
app.use("/api/daybook/debit", debitRoutes);

/* ✅ PURCHASE ROUTES */
app.use("/api/purchase", purchaseRoutes);

/* ================= ROOT ================= */
app.get("/", (req,res)=>{
  res.send("Shrivas Traders Backend API running 🚀");
});



/* ================= 404 HANDLER ================= */
app.use((req,res)=>{
  res.status(404).json({
    success:false,
    message:"Route not found"
  });
});

/* ================= ERROR HANDLER ================= */
app.use((err,req,res,next)=>{
  console.error("Server Error:",err);
  res.status(500).json({
    success:false,
    message:"Internal server error"
  });
});

/* ================= START SERVER ================= */
const PORT = process.env.PORT || 5000;

app.listen(PORT,()=>{
  console.log(`✅ Server running on http://localhost:${PORT}`);
});