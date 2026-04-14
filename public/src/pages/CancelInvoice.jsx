import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AllInvoices.css";

export default function CancelInvoice(){

const [list,setList] = useState([]);
const [loading,setLoading] = useState(false);
const [search,setSearch] = useState("");

const navigate = useNavigate();


/* ================= SEARCH INVOICE ================= */

useEffect(()=>{

if(!search.trim()){
setList([]);
return;
}

const controller = new AbortController();

const fetchInvoices = async()=>{

try{

setLoading(true);

const res = await fetch(
`https://api.mahayashada.org/shrivas/api/invoice/recent?search=${search}`,
{ signal:controller.signal }
);

const data = await res.json();

if(data.success){

setList(data.invoices || []);

}else{

setList([]);

}

}catch(err){

if(err.name !== "AbortError"){
console.error(err);
}

}
finally{

setLoading(false);

}

};

fetchInvoices();

return ()=> controller.abort();

},[search]);


/* ================= FORMAT DATE ================= */

const formatDate = (date)=>{

if(!date) return "-";

return new Date(date).toLocaleDateString("en-GB");

};


/* ================= UI ================= */

return(

<div className="ai-page">

<h1 className="ai-title">
Cancel Invoice
</h1>
<button
className="tnc-btn tnc-back"
onClick={()=>navigate(-1)}
>
← Back
</button>




{/* SEARCH BAR */}

<div className="ai-filter mt-2">

<div className="ai-search-wrap">

<span className="ai-search-icon">🔍</span>

<input
type="text"
placeholder="Search Invoice No..."
value={search}
onChange={e=>setSearch(e.target.value)}
/>

</div>

</div>


{/* TABLE */}

<div className="ai-table-wrapper">

<table className="ai-table">

<thead>

<tr>

<th>#</th>
<th>Invoice No</th>
<th>Name</th>
<th>Mobile</th>
<th>Invoice Date</th>
<th>Net Amount</th>

</tr>

</thead>

<tbody>

{loading ? (

<tr>
<td colSpan="6" className="ai-empty">
Searching...
</td>
</tr>

) : list.length === 0 ? (

<tr>
<td colSpan="6" className="ai-empty">
Search invoice number to cancel
</td>
</tr>

) : (

list.map((inv,i)=>(

<tr key={inv.invoice_no}>

<td>{i+1}</td>

<td
className="ai-link"
onClick={()=>navigate(`/cancel-view/${inv.invoice_no}`)}
>
{inv.invoice_no}
</td>

<td>{inv.customer_name}</td>

<td>{inv.customer_mobile}</td>

<td>{formatDate(inv.invoice_date)}</td>

<td>
₹ {Number(inv.net_amount).toLocaleString("en-IN")}
</td>

</tr>

))

)}

</tbody>

</table>

</div>

</div>

);

}