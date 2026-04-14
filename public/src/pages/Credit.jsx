import { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import "./Credit.css";
import { useNavigate } from "react-router-dom";

export default function Credit(){
    const navigate = useNavigate();
const today = new Date().toISOString().split("T")[0];

const [rows,setRows] = useState([]);
const [total,setTotal] = useState(0);
const [loading,setLoading] = useState(false);

/* FILTER STATE */

const [search,setSearch] = useState("");
const [from,setFrom] = useState(today);
const [to,setTo] = useState(today);

/* QUERY STATE */

const [query,setQuery] = useState({
search:"",
from:today,
to:today
});


/* ================= DATE FORMAT ================= */

const formatDate = (d)=>{
const date = new Date(d);
const day = String(date.getDate()).padStart(2,"0");
const month = String(date.getMonth()+1).padStart(2,"0");
const year = date.getFullYear();
return `${day}/${month}/${year}`;
};


/* ================= API LOAD ================= */

useEffect(()=>{
loadData();
},[query]);


const loadData = async ()=>{

try{

setLoading(true);

const url =
`https://api.mahayashada.org/shrivas/api/daybook/credit?search=${query.search}&from=${query.from}&to=${query.to}`;

const res = await fetch(url);

const data = await res.json();

setRows(data.rows || []);
setTotal(data.total || 0);

}catch(err){

console.log(err);

}finally{

setLoading(false);

}

};


/* ================= SEARCH BUTTON ================= */

const handleSearch = ()=>{

setQuery({
search,
from,
to
});

};


/* ================= EXPORT EXCEL ================= */

const exportExcel = ()=>{

const exportData = rows.map((r,i)=>({
"No": i+1,
Customer: r.party_name,
Type: r.type,
Reference: r.reference,
Date: formatDate(r.date),
Amount: r.amount
}));

const ws = XLSX.utils.json_to_sheet(exportData);
const wb = XLSX.utils.book_new();

XLSX.utils.book_append_sheet(wb,ws,"Credit");

XLSX.writeFile(wb,"credit-daybook.xlsx");

};


/* ================= UI ================= */

return(

<div className="credit-page">

<div className="credit-header">

<button
className="tnc-btn tnc-back"
onClick={()=>navigate(-1)}
>
← Back
</button>

<h2 className="credit-title">
Credit Transactions
</h2>

<button
className="excel-btn"
onClick={exportExcel}
>
Export Excel
</button>

</div>


{/* ================= SEARCH ================= */}

<div className="crx-search">

<input
className="crx-search-text"
type="text"
placeholder="Search invoice / customer / mobile..."
value={search}
onChange={(e)=>setSearch(e.target.value)}
/>

<input
className="crx-search-date"
type="date"
value={from}
onChange={(e)=>setFrom(e.target.value)}
/>

<input
className="crx-search-date"
type="date"
value={to}
onChange={(e)=>setTo(e.target.value)}
/>

<button
className="crx-search-btn"
onClick={handleSearch}
>
Search
</button>

</div>

{/* ================= TABLE ================= */}

<div className="credit-table">

<table>

<thead>

<tr>
<th>#</th>
<th> Name Of Customer / Party</th>
<th>Type</th>
<th>Invoice / Receipt No.</th>
<th>Date</th>
<th>Amount</th>
</tr>

</thead>

<tbody>

{loading ? (

<tr>
<td colSpan="6" className="loading">
Loading...
</td>
</tr>

) : rows.length === 0 ? (

<tr>
<td colSpan="6" className="loading">
No Data
</td>
</tr>

) : (

rows.map((r,i)=>(

<tr key={i}>

<td className="center">{i+1}</td>

<td className="party">
{r.party_name}
</td>

<td className="center">
{r.type}
</td>

<td className="center ref-link">

<span
onClick={()=>{

if(r.type === "RECEIPT"){

navigate(`/dashboard/receipt-view/${r.reference}`);

}else{

navigate(`/invoice-view/${r.reference}`);

}

}}
>
{r.reference}
</span>

</td>

<td className="center">
{formatDate(r.date)}
</td>

<td className="center amount">
₹ {r.amount}
</td>

</tr>

))

)}

</tbody>


<tfoot>

<tr>
<td colSpan="5" className="total-label">
TOTAL
</td>

<td className="total-amount">
₹ {total}
</td>
</tr>

</tfoot>

</table>

</div>

</div>

);

}