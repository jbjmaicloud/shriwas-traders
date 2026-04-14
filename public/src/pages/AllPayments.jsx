import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";

import "./AllPayments.css";

export default function AllPayments(){
    const navigate = useNavigate();

const [payments,setPayments] = useState([]);
const [search,setSearch] = useState("");
const [from,setFrom] = useState("");
const [to,setTo] = useState("");
const [loading,setLoading] = useState(false);
const [error,setError] = useState("");

/* ================= FETCH PAYMENTS ================= */

const fetchPayments = useCallback(async ()=>{

try{

setLoading(true);
setError("");

let url = `https://api.mahayashada.org/shrivas/api/payment-out/list?search=${search}&from=${from}&to=${to}`;

const res = await fetch(url);

if(!res.ok){
throw new Error("Failed to fetch payments");
}

const data = await res.json();

if(data.success){
setPayments(data.payments || []);
}else{
setPayments([]);
}

}catch(err){
setError("Unable to load payments");
}

setLoading(false);

},[search,from,to]);

/* ================= FETCH EFFECT ================= */

useEffect(()=>{
fetchPayments();
},[fetchPayments]);

/* ================= UI ================= */

return(

<div className="pay-page">
<button
className="tnc-btn tnc-back"
onClick={()=>navigate(-1)}
>
← Back
</button>
<h1 className="pay-title">All Payment Entries</h1>

{/* SEARCH AREA */}

<div className="pay-search">

<input
className="pay-search-input"
type="text"
placeholder="Search party / payment no..."
value={search}
onChange={(e)=>setSearch(e.target.value)}
/>

<div className="date-box">

<label>From</label>

<input
type="date"
value={from}
onChange={(e)=>setFrom(e.target.value)}
/>

</div>

<div className="date-box">

<label>To</label>

<input
type="date"
value={to}
onChange={(e)=>setTo(e.target.value)}
/>

</div>

<button
className="pay-search-btn"
onClick={fetchPayments}
>
Search
</button>

</div>

{/* ================= TABLE ================= */}

{loading && (
<div className="pay-loading">Loading payments...</div>
)}

{error && (
<div className="pay-error">{error}</div>
)}

{!loading && payments.length === 0 && (
<div className="pay-empty">No payments found</div>
)}

{payments.length > 0 && (

<table className="pay-table">

<thead>
<tr>
<th>#</th>
<th>Payment No</th>
<th className="party">Party Name</th>
<th>Date</th>
<th>Mode Of Payment</th>
<th>Amount</th>
</tr>
</thead>

<tbody>

{payments.map((p,i)=>{

const date = new Date(p.payment_date).toLocaleDateString("en-GB");
const amount = Number(p.amount).toLocaleString("en-IN");

return(

<tr key={p.id || i}>

<td>{i+1}</td>

<td>
<Link to={`/dashboard/payment-view/${p.payment_no}`}>
{p.payment_no}
</Link>
</td>

<td className="party">{p.party_name}</td>

<td>{date}</td>

<td>{p.account_type}</td>

<td className="amt">₹ {amount}</td>

</tr>

);

})}

</tbody>

</table>

)}

</div>

);
}