import { useEffect,useState,useMemo } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import "./AllPending.css";

export default function AllPending(){

const navigate = useNavigate();

const [rows,setRows] = useState([]);
const [search,setSearch] = useState("");
const [loading,setLoading] = useState(true);

const money = v => `₹ ${(Number(v)||0).toLocaleString("en-IN")}`;


/* ================= FETCH ================= */

useEffect(()=>{

fetch("https://api.mahayashada.org/shrivas/api/dashboard/details?type=allPending")
.then(r=>r.json())
.then(d=>{
if(d.success) setRows(d.rows || []);
})
.finally(()=>setLoading(false));

},[]);


/* ================= FILTER ================= */

const filtered = useMemo(()=>{

if(!search.trim()) return rows;

const term = search.toLowerCase().replace(/[-\s]/g,"");

return rows.filter(r=>{

const name = r.customer_name?.toLowerCase().replace(/\s/g,"") || "";
const mobile = r.customer_mobile || "";
const invoice = String(r.invoice_no).toLowerCase().replace(/[-\s]/g,"");

return (
name.includes(term) ||
mobile.includes(term) ||
invoice.includes(term)
);

});

},[rows,search]);



/* ================= TOTALS ================= */

const totals = useMemo(()=>{

return filtered.reduce((acc,row)=>{

acc.net += Number(row.net_amount||0);
acc.pending += Number(row.pending_amount||0);

return acc;

},{net:0,pending:0});

},[filtered]);



/* ================= EXPORT ================= */

const exportExcel = ()=>{

if(!filtered.length) return;

const data = filtered.map(r=>({

Invoice:r.invoice_no,
Customer:r.customer_name,
Mobile:r.customer_mobile,
Address:r.customer_address,
Net:r.net_amount,
Pending:r.pending_amount,
CommittedDate:r.committed_date || "-"

}));

data.push({

Invoice:"TOTAL",
Customer:"",
Mobile:"",
Address:"",
Net:totals.net,
Pending:totals.pending,
CommittedDate:""

});

const ws=XLSX.utils.json_to_sheet(data);
const wb=XLSX.utils.book_new();

XLSX.utils.book_append_sheet(wb,ws,"Pending");

const buffer=XLSX.write(wb,{bookType:"xlsx",type:"array"});

saveAs(new Blob([buffer]),"All_Pending_Report.xlsx");

};



/* ================= UI ================= */

return(

<div className="pending-page">

<div className="pending-header">

<button onClick={()=>navigate(-1)} className="back-btn">
← Back
</button>

<h2 className="page-title">ALL PENDING INVOICES</h2>

<button className="export-btn" onClick={exportExcel}>
Export Excel
</button>

</div>


<div className="filter-box">

<div className="search-wrapper">

<span className="search-icon">🔍</span>

<input
type="text"
placeholder="Search customer / mobile / invoice..."
value={search}
maxLength={40}
onChange={(e)=>setSearch(e.target.value.replace(/^\s+/,""))}
/>

</div>

</div>


<table className="pending-table">

<thead>
<tr>
<th>Invoice No</th>
<th>Customer Name</th>
<th>Mobile</th>
<th>Place Of Supply</th>
<th className="text-center">Net Amount</th>
<th className="text-center">Pending Amount</th>
<th>Committed Date</th>
</tr>
</thead>

<tbody>

{loading ?(

<tr>
<td colSpan="7" className="no-data">
Loading...
</td>
</tr>

):filtered.length===0 ?(

<tr>
<td colSpan="7" className="no-data">
No Pending Found
</td>
</tr>

):(filtered.map(r=>(

<tr key={r.invoice_no}>

<td
className="tc-link"
onClick={()=>navigate(`/invoice-view/${r.invoice_no}`)}
>
{r.invoice_no}
</td>

<td>{r.customer_name}</td>

<td>{r.customer_mobile}</td>

<td className="pending-address">
{r.customer_address || "-"}
</td>

<td className="text-right">
{money(r.net_amount)}
</td>

<td className="text-right pending-amt">
{money(r.pending_amount)}
</td>

<td>{r.committed_date || "-"}</td>

</tr>

)))}

</tbody>


{filtered.length>0 && (

<tfoot>

<tr>

<td colSpan="4" className="total-label">
TOTAL
</td>

<td className="text-right total-value">
Net: {money(totals.net)}
</td>

<td className="text-right total-value pending-amt">
Pending: {money(totals.pending)}
</td>

<td></td>

</tr>

</tfoot>

)}

</table>

</div>

);

}