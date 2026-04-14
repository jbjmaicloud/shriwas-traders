import { Routes, Route, Navigate } from "react-router-dom";
import { useState, useCallback } from "react";

import Header from "./components/Header";
import Hero from "./pages/Hero";
import ProductList from "./components/ProductList";
import Cart from "./components/Cart";
import Invoice from "./components/Invoice";
import AdminLogin from "./pages/AdminLogin";
import AboutUs from "./pages/AboutUs";
import ContactUs from "./components/ContactUs";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import Report from "./pages/Report";
import QuickInvoice from "./pages/QuickInvoice";
import AdminDashboard from "./pages/AdminDashboard";
import AllInvoices from "./pages/AllInvoices";
import ViewInvoice from "./pages/ViewInvoice";
import DashboardDetails from "./pages/DashboardDetails";
import PurchaseBill from "./pages/PurchaseBill";
import PurchaseList from "./pages/PurchaseList";
import ViewPurchase from "./pages/ViewPurchase";
import PurchaseSearch from "./pages/PurchaseSearch";
import StockView from "./pages/StockView";
import LowStock from "./pages/LowStock";
import AddProduct from "./pages/AddProduct";
import UpdateProduct from "./pages/UpdateProduct";
import AllPending from "./pages/AllPending";
import TotalSalesCollection from "./pages/TotalSalesCollection";
import AmountReceivedToday from "./pages/AmountReceivedToday";
import AllCustomers from "./pages/AllCustomers";
import TodayNewCustomers from "./pages/TodayNewCustomers";
import TopCustomers from "./pages/TopCustomers";
import OverdueCustomers from "./pages/OverdueCustomers";
import OtherCharges from "./pages/OtherCharges";
import Payment from "./pages/Payment";
import AllPayments from "./pages/AllPayments";
import ViewPayment from "./pages/ViewPayment";
import CreateReceipt from "./pages/CreateReceipt";
import AllReceipts from "./pages/AllReceipts";
import ViewReceipt from "./pages/ViewReceipt";
import Credit from "./pages/Credit";
import Debit from "./pages/Debit";
import DaybookComparison from "./pages/DaybookComparison";
import CancelInvoice from "./pages/CancelInvoice";
import CancelInvoiceView from "./pages/CancelInvoiceView";
import CancelledInvoices from "./pages/CancelledInvoices";
import PendingInvoice from "./pages/PendingInvoice";

export default function App() {
  const [cart, setCart] = useState([]);
  const [isAdmin, setAdmin] = useState(
    localStorage.getItem("isAdmin") === "true"
  );
  const [showAdminLogin, setShowAdminLogin] = useState(false);

  /* ================= ADD TO CART (SUPPORT REPLACE) ================= */
  const addToCart = useCallback((product, overwrite = false) => {
    setCart((prev) => {
      const exist = prev.find(
        (i) => i.product_id === product.product_id
      );
  
      // ✅ REMOVE ITEM
      if (product.qty === 0) {
        return prev.filter(
          (i) => i.product_id !== product.product_id
        );
      }
  
      if (exist) {
        return prev.map((i) =>
          i.product_id === product.product_id
            ? {
                ...i,
                qty: overwrite ? product.qty : i.qty + 1
              }
            : i
        );
      }
  
      return [...prev, { ...product, qty: product.qty || 1 }];
    });
  }, []);
  
  
  

  /* ================= INCREASE ================= */
  const increaseQty = useCallback((product_id) => {
    setCart((prev) =>
      prev.map((item) =>
        item.product_id === product_id
          ? { ...item, qty: item.qty + 1 }
          : item
      )
    );
  }, []);

  /* ================= DECREASE ================= */
  const decreaseQty = useCallback((product_id) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.product_id === product_id
            ? { ...i, qty: i.qty - 1 }
            : i
        )
        .filter((i) => i.qty > 0)
    );
  }, []);
  

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <>
      {/* ================= HEADER ================= */}
      <div className="no-print">
        <Header
          isAdmin={isAdmin}
          setAdmin={setAdmin}
          openAdmin={() => setShowAdminLogin(true)}
          cartCount={totalItems}
        />
      </div>

      <ScrollToTop />

      <Routes>

        {/* ================= HOME ================= */}
        <Route
          path="/"
          element={
            <>
              <Hero />
              <AboutUs />
           
              <ContactUs />
            </>
          }
        />

        {/* ================= PRODUCTS ================= */}
        <Route
          path="/products"
          element={
            <ProductList
            cart={cart}
            addToCart={addToCart}
            decreaseQty={decreaseQty}
          />
          }
        />

        {/* ================= PURCHASE BILL ================= */}
<Route
  path="/purchase"
  element={
    isAdmin ? <PurchaseBill /> : <Navigate to="/" replace />
  }
/>

{/* ================= PURCHASE LIST ================= */}
<Route
  path="/purchase-list"
  element={
    isAdmin ? <PurchaseList /> : <Navigate to="/" replace />
  }
/>

{/* ================= VIEW PURCHASE ================= */}
<Route
  path="/purchase-view/:id"
  element={
    isAdmin ? <ViewPurchase /> : <Navigate to="/" replace />
  }
/>

<Route
 path="/purchase-search"
 element={isAdmin ? <PurchaseSearch/> : <Navigate to="/" />}
/>

        {/* ================= CART ================= */}
        <Route
          path="/cart"
          element={
            <Cart
              cart={cart}
              addToCart={addToCart}
              increaseQty={increaseQty}
              decreaseQty={decreaseQty}
              isAdmin={isAdmin}
              openAdmin={() => setShowAdminLogin(true)}
            />
          }
        />

        {/* ================= INVOICE ================= */}
        <Route
          path="/invoice"
          element={
            cart.length > 0 ? (
              <Invoice cart={cart} />
            ) : (
              <Navigate to="/cart" replace />
            )
          }
        />

        {/* ================= REPORT ================= */}
        <Route
          path="/report"
          element={
            isAdmin ? <Report /> : <Navigate to="/" replace />
          }
        />

        {/* ================= QUICK INVOICE ================= */}
        <Route
          path="/quick-invoice"
          element={
            isAdmin ? <QuickInvoice /> : <Navigate to="/" replace />
          }
        />

        {/* ALL INVOICES */}
<Route
path="/all-invoices"
element={
isAdmin ? <AllInvoices /> : <Navigate to="/" replace />
}
/>
<Route path="/invoice-view/:invoiceNo" element= { isAdmin ?  <ViewInvoice/> : <Navigate to="/" replace />
} />

        {/* ================= ADMIN DASHBOARD ================= */}
        <Route
          path="/admin-dashboard"
          element={
            isAdmin ? <AdminDashboard /> : <Navigate to="/" replace />
          }
        />

        {/* ================= STOCK VIEW ================= */}
<Route
  path="/dashboard/stock"
  element={
    isAdmin ? <StockView /> : <Navigate to="/" replace />
  }
/>



{/* ================= LOW STOCK ALERT ================= */}
<Route
  path="/dashboard/lowStock"
  element={
    isAdmin ? <LowStock /> : <Navigate to="/" replace />
  }
/>

{/* ================= ADD PRODUCT ================= */}
<Route
  path="/dashboard/addProduct"
  element={
    isAdmin ? <AddProduct /> : <Navigate to="/" replace />
  }
/>

{/* ================= UPDATE PRODUCT ================= */}
<Route
  path="/dashboard/updateProduct"
  element={
    isAdmin ? <UpdateProduct /> : <Navigate to="/" replace />
  }
/>

<Route
  path="/dashboard/all-pending"
  element={
    isAdmin ? <AllPending /> : <Navigate to="/" replace />
  }
/>

<Route
  path="/dashboard/sales-collection"
  element={
    isAdmin ? <TotalSalesCollection /> : <Navigate to="/" replace />
  }
/>

<Route
  path="/dashboard/amountReceivedToday"
  element={
    isAdmin ? <AmountReceivedToday /> : <Navigate to="/" replace />
  }
/>

<Route
  path="/dashboard/allCustomers"
  element={
    isAdmin ? <AllCustomers /> : <Navigate to="/" replace />
  }
/>

<Route
  path="/dashboard/newCustomers"
  element={
    isAdmin ? <TodayNewCustomers /> : <Navigate to="/" replace />
  }
/>

<Route
  path="/dashboard/topCustomers"
  element={
    isAdmin ? <TopCustomers /> : <Navigate to="/" replace />
  }
/>

<Route
  path="/dashboard/overdueCustomers"
  element={
    isAdmin ? <OverdueCustomers /> : <Navigate to="/" replace />
  }
/>
<Route
  path="/dashboard/other-charges"
  element={
    isAdmin ? <OtherCharges /> : <Navigate to="/" replace />
  }
/>

<Route
  path="/dashboard/payment"
  element={
    isAdmin ? <Payment/> : <Navigate to="/" replace />
  }
/>
<Route
  path="/dashboard/payments"
  element={
    isAdmin ? <AllPayments/> : <Navigate to="/" replace />
  }
/>

<Route
  path="/dashboard/payment-view/:paymentNo"
  element={
    isAdmin ? <ViewPayment /> : <Navigate to="/" replace />
  }
/>

<Route
path="/dashboard/receipt"
element={
isAdmin ? <CreateReceipt/> : <Navigate to="/" replace />
}
/>

<Route
path="/dashboard/all-receipts"
element={
isAdmin ? <AllReceipts/> : <Navigate to="/" replace />
}
/>

<Route
  path="/dashboard/receipt-view/:receiptNo"
  element={
    isAdmin ? <ViewReceipt/> : <Navigate to="/" replace />
  }
/>

<Route
  path="/dashboard/credit"
  element={
    isAdmin ? <Credit/> : <Navigate to="/" replace />
  }
/>
<Route
  path="/dashboard/debit"
  element={
    isAdmin ? <Debit/> : <Navigate to="/" replace />
  }
/>

<Route
  path="/dashboard/daybook"
  element={
    isAdmin ? <DaybookComparison/> : <Navigate to="/" replace />
  }
/>

<Route path="/cancel-invoice" element={

isAdmin ? <CancelInvoice/>:  <Navigate to="/" replace />

} 
/>

<Route path="/cancel-view/:invoiceNo" 
element={

  isAdmin ?   <CancelInvoiceView/>:  <Navigate to="/" replace />

} />

<Route path="/cancelled-invoices" element=
{
  isAdmin ?  <CancelledInvoices/>:  <Navigate to="/" replace />
  
  } />



 {/* 🔥 ADD THIS */}
 <Route path="/purchase/edit/:id" element=
 {
  isAdmin ? <PurchaseBill />:  <Navigate to="/" replace />
 
 } />

<Route
  path="/pending-invoice"
  element={
    isAdmin ? <PendingInvoice/> : <Navigate to="/" replace />
  }
/>


        {/* ================= STATIC ================= */}
        <Route path="/about" element={<AboutUs />} />
        <Route path="/contact" element={<ContactUs />} />

        <Route path="/dashboard/:type" element={<DashboardDetails/>}/>

      </Routes>

      

      {/* ================= FOOTER ================= */}
      <div className="no-print">
        <Footer />
      </div>

      {/* ================= ADMIN LOGIN ================= */}
      {showAdminLogin && (
        <div className="no-print">
          <AdminLogin
            visible={showAdminLogin}
            close={() => setShowAdminLogin(false)}
            setAdmin={setAdmin}
          />
        </div>
      )}
    </>
  );
}
