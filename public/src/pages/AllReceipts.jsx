import { useState,useEffect,useCallback } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";

import "./AllPayments.css";

export default function AllReceipts(){
    const navigate = useNavigate();

const [receipts,setReceipts]=useState([]);
const [search,setSearch]=useState("");
const [debouncedSearch,setDebouncedSearch]=useState("");
const [from,setFrom]=useState("");
const [to,setTo]=useState("");
const [loading,setLoading]=useState(false);

/* ================= DEBOUNCE SEARCH ================= */

useEffect(()=>{

const timer=setTimeout(()=>{
setDebouncedSearch(search);
},400);

return ()=>clearTimeout(timer);

},[search]);

/* ================= FETCH ================= */

const fetchReceipts = useCallback(async()=>{

try{

setLoading(true);

const url=`https://api.mahayashada.org/shrivas/api/payment-in/list?search=${debouncedSearch}&from=${from}&to=${to}`;

const res=await fetch(url);

const data=await res.json();

if(data.success){
setReceipts(data.receipts || []);
}

}catch(err){

console.error(err);

}

setLoading(false);

},[debouncedSearch,from,to]);

/* ================= EFFECT ================= */

useEffect(()=>{
fetchReceipts();
},[fetchReceipts]);

/* ================= UI ================= */

return(

<div className="pay-page">
<button
className="tnc-btn tnc-back"
onClick={()=>navigate(-1)}
>
← Back
</button>


<h1 className="pay-title">All Receipt Entries</h1>

{/* SEARCH */}

{/* SEARCH */}

<div className="pay-search">

<input
type="text"
placeholder="Search party / receipt no..."
value={search}
onChange={e=>setSearch(e.target.value)}
className="search-input"
/>

<div className="date-box">

<label>From</label>

<input
type="date"
value={from}
onChange={e=>setFrom(e.target.value)}
/>

</div>

<div className="date-box">

<label>To</label>

<input
type="date"
value={to}
onChange={e=>setTo(e.target.value)}
/>

</div>

<button
className="search-btn"
onClick={fetchReceipts}
>
Search
</button>

</div>

{/* TABLE */}

<table className="pay-table">

<thead>
<tr>
<th>#</th>
<th>Receipt No</th>
<th className="party">Party Name</th>
<th>Date</th>
<th>Account</th>
<th>Amount</th>
</tr>
</thead>

<tbody>

{receipts.length===0 && !loading ? (

<tr>
<td colSpan="6" className="pay-empty">
No receipts found
</td>
</tr>

):(receipts.map((r,i)=>{

const date=new Date(r.receipt_date).toLocaleDateString("en-GB");

return(

<tr key={r.id}>

<td>{i+1}</td>

<td>
<Link to={`/dashboard/receipt-view/${r.receipt_no}`}>
{r.receipt_no}
</Link>
</td>

<td className="party">{r.party_name}</td>

<td>{date}</td>

<td>{r.account_type}</td>

<td className="amt">
₹ {Number(r.amount).toLocaleString("en-IN")}
</td>

</tr>

)

}))}

</tbody>

</table>

{loading && <div className="pay-loading">Loading...</div>}

</div>

);

}