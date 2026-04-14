import { useEffect,useState,useMemo } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import "./OverdueCustomers.css";

export default function OverdueCustomers(){

const navigate = useNavigate();

const [rows,setRows] = useState([]);
const [loading,setLoading] = useState(true);

const [search,setSearch] = useState("");
const [fromDate,setFromDate] = useState("");
const [toDate,setToDate] = useState("");

const money = v => `₹ ${(Number(v)||0).toLocaleString("en-IN")}`;


/* ================= FETCH ================= */

useEffect(()=>{

fetch("https://api.mahayashada.org/shrivas/api/dashboard/details?type=overdueCustomers")
.then(r=>r.json())
.then(d=>{
if(d.success) setRows(d.rows || []);
})
.finally(()=>setLoading(false));

},[]);


/* ================= FILTER ================= */

const filtered = useMemo(()=>{

let data=[...rows];

if(search.trim()){

const term = search.toLowerCase().replace(/[-\s]/g,"");

data=data.filter(r=>{

const name=r.customer_name?.toLowerCase().replace(/\s/g,"") || "";
const mobile=r.customer_mobile || "";
const invoice=String(r.invoice_no).toLowerCase().replace(/[-\s]/g,"");

return(
name.includes(term) ||
mobile.includes(term) ||
invoice.includes(term)
);

});

}

if(fromDate){
data=data.filter(r =>
r.committed_date &&
new Date(r.committed_date)>=new Date(fromDate)
);
}

if(toDate){
data=data.filter(r =>
r.committed_date &&
new Date(r.committed_date)<=new Date(toDate)
);
}

return data;

},[rows,search,fromDate,toDate]);


/* ================= TOTAL ================= */

const totals = useMemo(()=>{

return filtered.reduce((acc,row)=>{

acc.net += Number(row.net_amount||0);
acc.pending += Number(row.pending_amount||0);

return acc;

},{ net:0,pending:0 });

},[filtered]);



/* ================= EXPORT ================= */

const exportExcel = ()=>{

if(!filtered.length) return;

const data = filtered.map(r=>({

Invoice:r.invoice_no,
Name:r.customer_name,
Mobile:r.customer_mobile,
Address:r.address || "-",
Net:r.net_amount,
Pending:r.pending_amount,
CommittedDate:r.committed_date || "-"

}));

const ws=XLSX.utils.json_to_sheet(data);
const wb=XLSX.utils.book_new();

XLSX.utils.book_append_sheet(wb,ws,"Overdue");

const buffer=XLSX.write(wb,{bookType:"xlsx",type:"array"});
saveAs(new Blob([buffer]),"Overdue_Customers.xlsx");

};



if(loading)
return <div className="od-load">Loading...</div>;



return(

<div className="od-page">

{/* HEADER */}

<div className="od-header">

<button className="od-btn" onClick={()=>navigate(-1)}>
← Back
</button>

<h2 className="od-title">Overdue Customers</h2>

<button className="od-btn od-export" onClick={exportExcel}>
Export Excel
</button>

</div>



{/* FILTERS */}

<div className="od-filter">

<input
type="text"
placeholder="Search invoice / customer / mobile..."
value={search}
onChange={(e)=>setSearch(e.target.value)}
/>

<div className="od-date">
<label>From</label>
<input
type="date"
value={fromDate}
onChange={(e)=>setFromDate(e.target.value)}
/>
</div>

<div className="od-date">
<label>To</label>
<input
type="date"
value={toDate}
onChange={(e)=>setToDate(e.target.value)}
/>
</div>

</div>



{/* TABLE */}

<div className="od-table-wrap">

<table className="od-table">

<thead>
<tr>
<th>Invoice No</th>
<th>Customer Name</th>
<th>Mobile</th>
<th>Place Of Supply</th>
<th>Net Amount</th>
<th>Pending Amount</th>
<th>Committed Date</th>
</tr>
</thead>

<tbody>

{filtered.length===0 ? (

<tr>
<td colSpan="7" className="od-empty">
No overdue customers
</td>
</tr>

):(filtered.map((r,i)=>(
<tr key={i}>

<td
className="tc-link"
onClick={()=>navigate(`/invoice-view/${r.invoice_no}`)}
>
{r.invoice_no}
</td>

<td>{r.customer_name}</td>
<td>{r.customer_mobile}</td>

<td className="od-address">
{r.address || "-"}
</td>

<td>{money(r.net_amount)}</td>

<td className="od-pending">
{money(r.pending_amount)}
</td>

<td>{r.committed_date || "-"}</td>

</tr>
)))}

</tbody>

<tfoot>
<tr>
<td colSpan="4"><strong>Total</strong></td>
<td><strong>Net:{money(totals.net)}</strong></td>
<td className="od-pending">Pending:<strong>{money(totals.pending)}</strong></td>
<td></td>
</tr>
</tfoot>

</table>

</div>

</div>

);

}