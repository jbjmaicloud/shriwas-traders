import { useState,useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import * as XLSX from "xlsx";
import "./Daybook.css";

export default function DaybookComparison(){

const navigate = useNavigate();

const today = new Date().toISOString().split("T")[0];

const [credit,setCredit] = useState([]);
const [debit,setDebit] = useState([]);

const [creditTotal,setCreditTotal] = useState(0);
const [debitTotal,setDebitTotal] = useState(0);

const [from,setFrom] = useState(today);
const [to,setTo] = useState(today);
const [search,setSearch] = useState("");

const [loading,setLoading] = useState(false);

/* ================= MODE TOTALS ================= */

const getModeTotals = (data) => {
  const totals = {};

  data.forEach(r => {
    const mode = (r.payment_mode || "OTHER").toUpperCase();

    if (!totals[mode]) totals[mode] = 0;

    totals[mode] += Number(r.amount || 0);
  });

  return totals;
};

const creditModeTotals = getModeTotals(credit);
const debitModeTotals = getModeTotals(debit);


/* ================= DATE FORMAT ================= */

const formatDate = (d)=>{
if(!d) return "-";
return new Date(d).toLocaleDateString("en-GB");
};


/* ================= NAVIGATION ================= */

const openReference = (r)=>{

const type = (r.type || "").toUpperCase();

if(type.includes("RECEIPT")){
navigate(`/dashboard/receipt-view/${r.receipt_no}`);
return;
}

if(type.includes("INVOICE")){
navigate(`/invoice-view/${r.reference}`);
return;
}

if(type.includes("PAYMENT")){
navigate(`/dashboard/payment-view/${r.reference}`);
return;
}

if(type.includes("PURCHASE")){
navigate(`/purchase-view/${r.id}`);
return;
}

};


/* ================= LOAD DATA ================= */

const loadData = async ()=>{

try{

setLoading(true);

const [creditRes,debitRes] = await Promise.all([

fetch(`https://api.mahayashada.org/shrivas/api/daybook/credit?search=${search}&from=${from}&to=${to}`),

fetch(`https://api.mahayashada.org/shrivas/api/daybook/debit?search=${search}&from=${from}&to=${to}`)

]);

const creditData = await creditRes.json();
const debitData = await debitRes.json();

setCredit(creditData.rows || []);
setCreditTotal(creditData.total || 0);

setDebit(debitData.rows || []);
setDebitTotal(debitData.total || 0);

}
catch(err){
console.error(err);
}
finally{
setLoading(false);
}

};


/* ================= AUTO SEARCH ================= */

useEffect(()=>{

const timer = setTimeout(()=>{
loadData();
},400);

return ()=>clearTimeout(timer);

},[search,from,to]);


/* ================= EXPORT EXCEL ================= */

const exportExcel = ()=>{

const rows = [

...credit.map(r=>({
type:"CREDIT",
party:r.party_name,
reference:r.reference || r.receipt_no,
date:formatDate(r.date),
amount:r.amount
})),

...debit.map(r=>({
type:"DEBIT",
party:r.party_name,
reference:r.reference,
date:formatDate(r.date),
amount:r.amount
}))

];

const ws = XLSX.utils.json_to_sheet(rows);
const wb = XLSX.utils.book_new();

XLSX.utils.book_append_sheet(wb,ws,"Daybook");

XLSX.writeFile(wb,"daybook.xlsx");

};


/* ================= UI ================= */

return(

<div className="db-page mt-5">

{/* HEADER */}

<div className="db-header">

<button
className="db-back"
onClick={()=>navigate(-1)}
>
← Back
</button>

<h2 className="db-page-title">
Daybook
</h2>

<button
className="db-export"
onClick={exportExcel}
>
Export Excel
</button>

</div>


{/* SEARCH BAR */}

<div className="db-search">

<input
className="db-search-input"
type="text"
placeholder="Search invoice / customer Name"
value={search}
onChange={(e)=>setSearch(e.target.value)}
/>

<div className="db-date-box">

<label>From</label>

<input
type="date"
value={from}
onChange={(e)=>setFrom(e.target.value)}
/>

</div>

<div className="db-date-box">

<label>To</label>

<input
type="date"
value={to}
onChange={(e)=>setTo(e.target.value)}
/>

</div>

<button
className="db-search-btn"
onClick={loadData}
>
Search
</button>

</div>


{/* TABLE GRID */}

<div className="db-grid">


{/* ================= CREDIT TABLE ================= */}

<div className="db-card">

<h3 className="db-title credit">
Credit (Money In)
</h3>
<div className="db-table-wrapper">
  <table className="db-table">

<thead>
<tr>
<th>#</th>
<th>Customer</th>
<th>Address</th>
<th>Reference</th>
<th>Date</th>
<th>M.O.P</th> 
<th>Amount</th>
</tr>
</thead>

<tbody>

{credit.map((r,i)=>{

const isReceipt =
(r.type || "").toLowerCase().includes("receipt") ||
(r.receipt_no && r.receipt_no !== "") ||
(r.reference || "").toUpperCase().startsWith("REC");

const ref = isReceipt
? (r.receipt_no || r.reference)
: r.reference;

const linkPath = isReceipt
? `/dashboard/receipt-view/${r.receipt_no || r.reference}`
: `/invoice-view/${r.reference}`;

return(

<tr key={r.id || i}>

<td className="db-center">{i+1}</td>

<td className="db-left">
{r.party_name}
</td>

<td className="db-left">
{r.address || "-"}
</td>

<td className="db-center db-ref-link">

<Link to={linkPath}>
{ref}
</Link>

</td>

<td className="db-center">
{formatDate(r.date)}
</td>
<td className="db-center">
  {r.payment_mode || "-"}
</td>

<td className="db-center db-credit-amt">
₹ {Number(r.amount).toLocaleString("en-IN")}
</td>

</tr>

)

})}

</tbody>

<tfoot>
<tr>
<td colSpan="6" className="db-total-label">TOTAL :</td>
<td className="db-credit-amt">
₹ {Number(creditTotal).toLocaleString("en-IN")}
</td>
</tr>
</tfoot>

</table>

<div className="db-mode-summary">

  <div>Cash: ₹ {Number(creditModeTotals.CASH || 0).toLocaleString("en-IN")}</div>

  <div>UPI: ₹ {Number(creditModeTotals.UPI || 0).toLocaleString("en-IN")}</div>

  <div>Other: ₹ {Number(
    (creditTotal || 0)
    - (creditModeTotals.CASH || 0)
    - (creditModeTotals.UPI || 0)
  ).toLocaleString("en-IN")}</div>

</div>
</div>

</div>

{/* ================= DEBIT TABLE ================= */}

<div className="db-card">

<h3 className="db-title debit">
Debit (Money Out)
</h3>

<table className="db-table">

<thead>
<tr>
<th>#</th>
<th>Party</th>
<th>Reference</th>
<th>Date</th>
<th>M.O.P</th>  
<th>Amount</th>
</tr>
</thead>

<tbody>

{debit.map((r,i)=>(

<tr key={r.id || i}>

<td className="db-center">{i+1}</td>

<td className="db-left">
{r.party_name}
</td>

<td className="db-center db-ref-link">

<span onClick={()=>openReference(r)}>
{r.reference}
</span>

</td>

<td className="db-center">
{formatDate(r.date)}
</td>

<td className="db-center">
  {r.payment_mode || "-"}
</td>

<td className="db-center db-debit-amt">
₹ {Number(r.amount).toLocaleString("en-IN")}
</td>

</tr>

))}

</tbody>

<tfoot>
<tr>
<td colSpan="5" className="db-total-label">TOTAL :</td>
<td className="db-debit-amt">
₹ {Number(debitTotal).toLocaleString("en-IN")}
</td>
</tr>
</tfoot>

</table>

<div className="db-mode-summary">

  <div>Cash: ₹ {Number(debitModeTotals.CASH || 0).toLocaleString("en-IN")}</div>

  <div>Purchase: ₹ {Number(debitModeTotals.PURCHASE || 0).toLocaleString("en-IN")}</div>

  <div>Other: ₹ {Number(
    (debitTotal || 0)
    - (debitModeTotals.CASH || 0)
    - (debitModeTotals.PURCHASE || 0)
  ).toLocaleString("en-IN")}</div>

</div>

</div>


</div>

{loading && <div className="db-loading">Loading...</div>}

</div>

);

}