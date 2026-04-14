import { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import "./Debit.css";
import { useNavigate } from "react-router-dom";

export default function Debit(){

const navigate = useNavigate();

const today = new Date().toISOString().split("T")[0];

const [rows,setRows] = useState([]);
const [total,setTotal] = useState(0);
const [loading,setLoading] = useState(false);

/* FILTER STATE */

const [search,setSearch] = useState("");
const [from,setFrom] = useState(today);
const [to,setTo] = useState(today);




/* ================= DATE FORMAT ================= */

const formatDate = (d)=>{
const date = new Date(d);
const day = String(date.getDate()).padStart(2,"0");
const month = String(date.getMonth()+1).padStart(2,"0");
const year = date.getFullYear();
return `${day}/${month}/${year}`;
};


/* ================= LOAD DATA ================= */

const loadData = async (f=from,t=to,s=search)=>{

try{

setLoading(true);

const params = new URLSearchParams();

if(s) params.append("search",s);
if(f) params.append("from",f);
if(t) params.append("to",t);

const res = await fetch(
`https://api.mahayashada.org/shrivas/api/daybook/debit?${params}`
);

const data = await res.json();

if(data.success){

setRows(data.rows || []);
setTotal(data.total || 0);

}else{

setRows([]);
setTotal(0);

}

}catch(err){

console.error(err);

}finally{

setLoading(false);

}

};


/* ================= FIRST LOAD ================= */

useEffect(()=>{
loadData();
},[]);


/* ================= SEARCH ================= */

const handleSearch = ()=>{
loadData(from,to,search);
};


/* ================= EXPORT EXCEL ================= */

const exportExcel = ()=>{

if(rows.length === 0){
alert("No data to export");
return;
}

const exportData = rows.map((r,i)=>({
"No": i+1,
Party: r.party_name,
Type: r.type,
Reference: r.reference,
Date: formatDate(r.date),
Amount: r.amount
}));

const ws = XLSX.utils.json_to_sheet(exportData);
const wb = XLSX.utils.book_new();

XLSX.utils.book_append_sheet(wb,ws,"Debit");

XLSX.writeFile(wb,"debit-daybook.xlsx");

};


/* ================= UI ================= */

return(

    <div className="dbt-page">
    
    {/* HEADER */}
    
    <div className="dbt-header">
    
    <button
    className="tnc-btn tnc-back"
    onClick={()=>navigate(-1)}
    >
    ← Back
    </button>
    
    <h2 className="dbt-title">
    Debit Transactions
    </h2>
    
    <button
    className="dbt-excel-btn"
    onClick={exportExcel}
    >
    Export Excel
    </button>
    
    </div>
    
    
    {/* ================= SEARCH ================= */}
    
    <div className="dbt-search-bar">
    
    <input
    className="dbt-search-input"
    type="text"
    placeholder="Search invoice / customer / mobile..."
    value={search}
    onChange={(e)=>setSearch(e.target.value)}
    />
    
    <input
    className="dbt-date-input"
    type="date"
    value={from}
    onChange={(e)=>setFrom(e.target.value)}
    />
    
    <input
    className="dbt-date-input"
    type="date"
    value={to}
    onChange={(e)=>setTo(e.target.value)}
    />
    
    <button
    className="dbt-search-btn"
    onClick={handleSearch}
    >
    Search
    </button>
    
    </div>
    
    
    {/* ================= TABLE ================= */}
    
    <div className="dbt-table">
    
    <table>
    
    <thead>
    
    <tr>
    <th className="dbt-center">#</th>
<th className="dbt-left">Name Of Party / Company</th>
<th className="dbt-left">Type</th>
<th className="dbt-center">Payment / Bill No.</th>
<th className="dbt-center">Date</th>
<th className="dbt-center">Amount</th>
    </tr>
    
    </thead>
    
    <tbody>

{loading ? (

<tr>
<td colSpan="6" className="dbt-loading">
Loading...
</td>
</tr>

) : rows.length === 0 ? (

<tr>
<td colSpan="6" className="dbt-loading">
No Data
</td>
</tr>

) : (

rows.map((r,i)=>(

<tr key={i}>

<td className="dbt-center">{i+1}</td>

<td className="dbt-left">
{r.party_name}
</td>

<td className="dbt-left">
{r.type}
</td>

<td className="dbt-center dbt-ref-link">

<span
onClick={()=>{

if(r.type === "PAYMENT OUT"){
navigate(`/dashboard/payment-view/${r.reference}`);
}

else if(r.type === "PURCHASE"){
navigate(`/purchase-view/${r.id}`);
}

}}
>
{r.reference}
</span>

</td>

<td className="dbt-center">
{formatDate(r.date)}
</td>

<td className="dbt-center dbt-amount">
₹ {r.amount}
</td>

</tr>

))

)}

</tbody>
    <tfoot>
    
    <tr className="dbt-total-row">
    
    <td colSpan="5" className="dbt-total-label">
    TOTAL
    </td>
    
    <td className="dbt-total-amount">
    ₹ {total}
    </td>
    
    </tr>
    
    </tfoot>
    
    </table>
    
    </div>
    
    </div>
    
    );
}