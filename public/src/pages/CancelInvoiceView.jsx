import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./CancelInvoiceView.css";

export default function CancelInvoiceView(){

const { invoiceNo } = useParams();
const navigate = useNavigate();

const [data,setData] = useState(null);
const [loading,setLoading] = useState(true);
const [error,setError] = useState(null);

/* ================= DATE FORMAT ================= */

const formatDate = (date)=>{
if(!date) return "-";
return new Date(date).toLocaleDateString("en-GB");
};


/* ================= FETCH INVOICE ================= */

useEffect(()=>{

const controller = new AbortController();

const loadInvoice = async()=>{

try{

setLoading(true);

const res = await fetch(
`https://api.mahayashada.org/shrivas/api/invoice/${invoiceNo}`,
{ signal:controller.signal }
);

const json = await res.json();

if(json.success){

setData(json.data || json);

}else{

setError("Invoice not found");

}

}catch(err){

if(err.name !== "AbortError"){
console.error(err);
setError("Server error");
}

}
finally{

setLoading(false);

}

};

loadInvoice();

return ()=> controller.abort();

},[invoiceNo]);


/* ================= CANCEL INVOICE ================= */

const cancelInvoice = async()=>{

const confirm = await Swal.fire({
title:"Cancel Invoice?",
text:"Stock will be restored and amounts will be reset",
icon:"warning",
showCancelButton:true,
confirmButtonText:"Yes Cancel",
cancelButtonText:"No"
});

if(!confirm.isConfirmed) return;

try{

const res = await fetch(
`https://api.mahayashada.org/shrivas/api/invoice/cancel/${invoiceNo}`,
{ method:"POST" }
);

const result = await res.json();

if(result.success){

await Swal.fire(
"Cancelled",
"Invoice cancelled successfully",
"success"
);

navigate("/cancel-invoice");

}else{

Swal.fire(result.message || "Cancel failed");

}

}catch(err){

console.error(err);
Swal.fire("Server error");

}

};


/* ================= UI STATES ================= */

if(loading)
return <div className="vi-msg">Loading invoice...</div>;

if(error)
return <div className="vi-msg error">{error}</div>;

if(!data || !data.invoice)
return <div className="vi-msg">Invoice not found</div>;


/* ================= SAFE DATA ================= */

const inv = data.invoice;
const items = data.items || [];
const payments = data.payments || [];


/* ================= PAYMENT TOTALS ================= */

let cash=0,upi=0,neft=0,rtgs=0,cheque=0;

payments.forEach(p=>{

if(p.payment_mode==="CASH") cash+=Number(p.amount);
if(p.payment_mode==="UPI") upi+=Number(p.amount);
if(p.payment_mode==="NEFT") neft+=Number(p.amount);
if(p.payment_mode==="RTGS") rtgs+=Number(p.amount);
if(p.payment_mode==="CHEQUE") cheque+=Number(p.amount);

});


/* ================= UI ================= */

return(

<div className="vi-page">

<div className="pdfinv-wrapper">

{/* HEADER */}

<div className="vi-header">

<div className="vi-brand">
<h1 className="vi-title">Shriwas Traders</h1>

<p className="vi-address">
GRXW+RG9, Bidkar Ward, Sindhi Colony,<br/>
Hinganghat, Maharashtra – 442301 <br/>
Mobile No: +91 9881737001
</p>

</div>

<div className="vi-center">
CANCEL INVOICE
</div>

<div className="vi-meta">
<p>
<strong>Invoice No:</strong> {inv.invoice_no}<br/>
<strong>Date:</strong> {formatDate(inv.invoice_date)}
</p>
</div>

</div>

<div className="vi-line"></div>


{/* CUSTOMER */}

<h3 className="vi-section">Customer Details</h3>

<div className="vi-customer">

<div>Name: {inv.customer_name}</div>
<div>Mobile: {inv.customer_mobile}</div>
<div>Vehicle: {inv.vehicle_no || "-"}</div>

<div className="full">
Place Of Supply: {inv.customer_address || "-"}
</div>

</div>


{/* ITEMS TABLE */}

<table className="vi-table">

<thead>

<tr>
<th>#</th>
<th className="left">Item</th>
<th>Qty</th>
<th>Unit</th>
<th>Rate</th>
<th>Amount</th>
</tr>

</thead>

<tbody>

{items.map((item,i)=>{

const amount = Number(item.quantity) * Number(item.rate);

return(

<tr key={i}>

<td>{i+1}</td>

<td className="left">
{item.product_name} {item.size || ""}
</td>

<td>{item.quantity}</td>
<td>{item.uom || "-"}</td>
<td>{item.rate}</td>
<td>{amount}</td>

</tr>

);

})}

</tbody>

</table>


{/* TOTAL */}

<div className="vi-total">

<div className="vi-grand">
Total: ₹ {Number(inv.net_amount || 0).toLocaleString("en-IN")}
</div>

</div>


<div className="vi-line"></div>


{/* PAYMENT SUMMARY */}

<h3 className="vi-section mt-3">Billing Summary</h3>

<div className="vi-bill">

<div><span>Paid Amount</span> {inv.amount_paid}</div>
<div><span>Pending Amount</span> {inv.pending_amount}</div>

{cash>0 && <div><span>Cash</span> ₹ {cash}</div>}
{upi>0 && <div><span>UPI</span> ₹ {upi}</div>}
{neft>0 && <div><span>NEFT</span> ₹ {neft}</div>}
{rtgs>0 && <div><span>RTGS</span> ₹ {rtgs}</div>}
{cheque>0 && <div><span>Cheque</span> ₹ {cheque}</div>}

</div>


{/* PAYMENT HISTORY */}

<h3 className="vi-section mt-3">Payment History</h3>

<div className="payment-table">

<div className="pay-head">
<span>#</span>
<span>Date</span>
<span>Amount</span>
<span>Mode</span>
<span>Remark</span>
</div>

{payments.length===0?(
<div className="pay-row-table">
<span>-</span>
<span>-</span>
<span>No Payments</span>
<span>-</span>
<span>-</span>
</div>
):(

payments.map((p,i)=>(

<div className="pay-row-table" key={i}>
<span>{i+1}</span>
<span>{formatDate(p.payment_date)}</span>
<span className="amt">₹ {p.amount}</span>
<span>{p.payment_mode}</span>
<span>{p.remarks || "-"}</span>
</div>

))

)}

</div>


{/* CANCEL BUTTON */}

{inv.is_cancelled ? (

<div className="cancelled-banner">
INVOICE CANCELLED
</div>

) : (

<div className="cancel-action">

<button
className="cancel-btn"
onClick={cancelInvoice}
>
Cancel Invoice
</button>

</div>

)}

</div>

</div>

);

}