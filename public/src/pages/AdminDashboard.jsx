import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

export default function AdminDashboard(){

  const [stats,setStats] = useState(null);
  const [lowStockCount,setLowStockCount] = useState(0);


  const navigate = useNavigate();

  /* ================= RESET ALERT SESSION ================= */
  useEffect(()=>{
    if(!sessionStorage.getItem("dashboardLoaded")){
      localStorage.removeItem("lowStockClosedTime");
      sessionStorage.setItem("dashboardLoaded","true");
    }
  },[]);

  /* ================= MONEY FORMATTER ================= */
  const money = v => `₹ ${(Number(v)||0).toLocaleString("en-IN")}`;

  /* ================= LOW STOCK ALERT ================= */
  useEffect(() => {

    const checkLowStock = async () => {
      try{
        const res = await fetch("https://api.mahayashada.org/shrivas/api/dashboard/low-stock");
        const d = await res.json();

        if(!d.success) return;

        const count = d.data.length;
        setLowStockCount(count);

        if(count === 0){
          setShowAlert(false);
          return;
        }

     

      

      }catch(err){
        console.log("Low stock fetch error:",err);
      }
    };

    checkLowStock();
    const interval = setInterval(checkLowStock,30000);
    return ()=>clearInterval(interval);

  },[]);

  /* ================= FETCH STATS ================= */
  useEffect(() => {

    const loadStats = async () => {
      try {
        const res = await fetch("https://api.mahayashada.org/shrivas/api/dashboard/stats");
  
        if (!res.ok)
          throw new Error("Server response failed");
  
        const data = await res.json();
  
        if (data.success && data.data) {
          setStats(data.data);
        } else {
          console.warn("Invalid stats response:", data);
          setStats({});
        }
  
      } catch (err) {
        console.error("Stats API Error:", err);
        setStats({});
      }
    };
  
    loadStats();
  
  }, []);

 

  if(stats === null) return <p>Loading dashboard...</p>;

  /* ================= DASHBOARD CARDS ================= */
  const cards = [

    {
      title:"",
      value:"Create Quick Invoice",
      theme:"emerald",
      type:"quickInvoice"
    },

    {
      title:"",
      value:" Create Purchase Bill",
      theme:"teal",
      type:"purchase"
    },

    {
      title:"",
      value:"Create Payment",
      theme:"green",
      type:"payment"
    },

    {
      title:"",
      value:"Create Receipt",
      theme:"violet",
      type:"receipt"
      },

      {
        title: "",
        value: "Cancel Invoice",
        theme: "red",
        type: "cancelInvoice"
      },

      {
        title:"",
        value:"View All Invoices",
        theme:"cyan",
        type:"allInvoices"
      },




      {
        title:"",
        value:"View Cancelled Invoices",
        theme:"red",
        type:"cancelInvoices"
      },

      {
        title:"",
        value:"View All Purchase Bills",
        theme:"pink",
        type:"allPurchases"
      },

      {
        title:"",
        value:"View All Payment",
        theme:"orange",
        type:"allPayments"
      },

      {
        title:"",
        value:"View All Receipts",
        theme:"emerald",
        type:"allReceipts"
        },
        
        {
          title:"",
          value:"Day Book",
          theme:"rose",
          type:"daybook"
        },

        {
          title:"All Pending Amount",
          value: money(stats?.totalPending),
          theme:"rose",
          type:"totalPending"
        },

        {
          title:"Today's Collection",
          value: money(stats?.todayCollection),
          theme:"emerald",
          type:"amountReceivedToday"
        },

    {
      title:"Today's Sales",
      value: money(stats?.todaySales),
      theme:"amber",
      type:"salesCollection"
    },

    {
      title:"Low Stock Alerts",
      value: lowStockCount > 0 ? `${lowStockCount} Alert` : "OK",
      theme:"fuchsia",
      type:"lowStock"
    },

    {
      title:"",
      value:"Add Product",
      theme:"green",
      type:"addProduct"
    },

    {
      title:"",
      value:"Update Products",
      theme:"blue",
      type:"updateProduct"
    },

    {
      title:"Overdue Customers",
      value: stats?.overdueCustomers || 0,
      theme:"red",
      type:"overdueCustomers"
    },


    {
      title:"New Customers Today",
      value: stats?.newCustomersToday || 0,
      theme:"sky",
      type:"newCustomers"
    },

    {
      title:"All Customers",
      value: stats?.totalCustomers || 0,
      theme:"violet",
      type:"topCustomers"
    },

    {
      title: "",
      value: "Add Pending Amount",
      theme: "orange",
      type: "pendingInvoice"
    }


  ];

  /* ================= UI ================= */
  return(
    <section className="adm-dash">

      <h2>Admin Dashboard</h2>
      
      <p className="adm-sub">Business overview & today’s performance</p>


      <div className="adm-grid">

        {cards.map((s,i)=>(
          <div
            className={`adm-card glass ${s.theme}`}
            key={i}
            onClick={() => {

              if (s.type === "purchase")
                navigate("/purchase");

              else if (s.type === "quickInvoice")
                navigate("/quick-invoice");

              else if (s.type === "addProduct")
                navigate("/dashboard/addProduct");

              else if (s.type === "updateProduct")
                navigate("/dashboard/updateProduct");

              else if (s.type === "totalPending")
                navigate("/dashboard/all-pending");

                else if (s.type === "salesCollection")
  navigate("/dashboard/sales-collection");

  
  else if (s.type === "newCustomers")
  navigate("/dashboard/newCustomers");

  else if (s.type === "topCustomers")
  navigate("/dashboard/topCustomers");

  else if (s.type === "overdueCustomers")
  navigate("/dashboard/overdueCustomers");

  else if (s.type === "otherCharges")
  navigate("/dashboard/other-charges");

  else if (s.type === "allInvoices")
  navigate("/all-invoices");

else if (s.type === "allPurchases")
  navigate("/purchase-list");

  else if (s.type === "payment")
  navigate("/dashboard/payment");

else if (s.type === "allPayments")
  navigate("/dashboard/payments");

  else if (s.type === "receipt")
navigate("/dashboard/receipt");

else if (s.type === "allReceipts")
navigate("/dashboard/all-receipts");

else if (s.type === "credit")
navigate("/dashboard/credit");

else if (s.type === "debit")
navigate("/dashboard/debit");

else if (s.type === "daybook")
navigate("/dashboard/daybook");

else if (s.type === "cancelInvoices")
navigate("/cancelled-invoices");

else if (s.type === "pendingInvoice")
  navigate("/pending-invoice");

  else if (s.type === "cancelInvoice")
  navigate("/cancel-invoice");
              else
                navigate(`/dashboard/${s.type}`);
            }}
          >

            <span className="bg-circle one"></span>
            <span className="bg-circle two"></span>

            <div className="adm-card-top">
              <span className="adm-title">{s.title}</span>
            </div>

            <div className="adm-value">{s.value}</div>

          </div>
        ))}

      </div>

    </section>
  );
}