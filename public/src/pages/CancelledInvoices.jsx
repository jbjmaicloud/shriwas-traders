import { useEffect,useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AllInvoices.css";

export default function CancelledInvoices(){

const [list,setList] = useState([]);
const [search,setSearch] = useState("");
const [fromDate,setFromDate] = useState("");
const [toDate,setToDate] = useState("");
const [loading,setLoading] = useState(false);

const navigate = useNavigate();


useEffect(()=>{

const load = async()=>{

setLoading(true);

const res = await fetch(
`https://api.mahayashada.org/shrivas/api/invoice/cancelled?search=${search}&fromDate=${fromDate}&toDate=${toDate}`
);

const data = await res.json();

if(data.success){
setList(data.invoices || []);
}

setLoading(false);

};

load();

},[search,fromDate,toDate]);


const formatDate = d =>
d ? new Date(d).toLocaleDateString("en-GB") : "-";


return(

<div className="ai-page">
<h1 className="ai-title">
Cancelled Invoices
</h1>
<button
className="tnc-btn tnc-back"
onClick={()=>navigate(-1)}
>
← Back
</button>



<div className="ai-filter mt-2">

<div className="ai-search-wrap">
<input
type="text"
placeholder="Search invoice / customer..."
value={search}
onChange={e=>setSearch(e.target.value)}
/>
</div>

<div className="ai-date-wrap">
<label>From</label>
<input
type="date"
value={fromDate}
onChange={e=>setFromDate(e.target.value)}
/>
</div>

<div className="ai-date-wrap">
<label>To</label>
<input
type="date"
value={toDate}
onChange={e=>setToDate(e.target.value)}
/>
</div>

</div>


<div className="ai-table-wrapper">

<table className="ai-table">

<thead>
<tr>
<th>#</th>
<th>Invoice No</th>
<th>Name</th>
<th>Mobile</th>
<th>Date</th>
</tr>
</thead>

<tbody>

{list.length===0 ? (

<tr>
<td colSpan="5" className="ai-empty">
No cancelled invoices
</td>
</tr>

):(list.map((inv,i)=>(

<tr key={i}>

<td>{i+1}</td>

<td
className="ai-link"
onClick={()=>navigate(`/invoice-view/${inv.invoice_no}`)}
>
{inv.invoice_no}
</td>

<td>{inv.customer_name}</td>
<td>{inv.customer_mobile}</td>
<td>{formatDate(inv.invoice_date)}</td>

</tr>

)))}

</tbody>

</table>

</div>

</div>

);

}