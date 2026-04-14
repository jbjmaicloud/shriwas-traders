import { useEffect,useState,useMemo,useRef } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import "./OtherCharges.css";

export default function OtherCharges(){

const navigate = useNavigate();

const [rows,setRows] = useState([]);
const [loading,setLoading] = useState(true);
const [error,setError] = useState("");

const [search,setSearch] = useState("");
const [from,setFrom] = useState("");
const [to,setTo] = useState("");

const abortRef = useRef(null);

const money = v => `₹ ${(Number(v)||0).toLocaleString("en-IN")}`;


/* ================= FETCH ================= */
const load = async()=>{

    try{
   
     if(abortRef.current)
       abortRef.current.abort();
   
     const controller = new AbortController();
     abortRef.current = controller;
   
     setLoading(true);
     setError("");
   
     const params = new URLSearchParams();
     params.append("type","otherCharges");
   
     // send search if typed
     if(search.trim())
       params.append("search",search.trim());
   
     // send dates only if selected
     if(from) params.append("from",from);
     if(to) params.append("to",to);
   
     const res = await fetch(
       `https://api.mahayashada.org/shrivas/api/dashboard/details?${params}`,
       { signal:controller.signal }
     );
   
     const data = await res.json();
   
     if(data.success)
       setRows(data.rows || []);
     else
       setRows([]);
   
    }catch(err){
     if(err.name !== "AbortError"){
       console.error(err);
       setError("Failed to load data");
     }
    }
    finally{
     setLoading(false);
    }
   
};


/* ================= AUTO LOAD (DEBOUNCE) ================= */
useEffect(()=>{

 const t = setTimeout(load,400); // debounce

 return ()=>clearTimeout(t);

},[search,from,to]);



/* ================= TOTAL ================= */
const totals = useMemo(()=>{

 return rows.reduce((a,r)=>{

  a.net += Number(r.net_amount)||0;
  a.load += Number(r.loading_charges)||0;
  a.unload += Number(r.unloading_charges)||0;
  a.other += Number(r.other_charges)||0;

  return a;

 },{ net:0, load:0, unload:0, other:0 });

},[rows]);



/* ================= EXPORT ================= */
const exportExcel = ()=>{

 if(!rows.length)
   return alert("No data to export");

 const sheet = rows.map(r=>({
  Invoice: r.invoice_no,
  Customer: r.customer_name,
  Mobile: r.customer_mobile,
  Net: r.net_amount,
  Loading: r.loading_charges,
  Unloading: r.unloading_charges,
  Other: r.other_charges,
  Date: new Date(r.invoice_date).toLocaleDateString("en-GB")
 }));

 sheet.push({
  Invoice:"TOTAL",
  Customer:"",
  Mobile:"",
  Net: totals.net,
  Loading: totals.load,
  Unloading: totals.unload,
  Other: totals.other
 });

 const ws = XLSX.utils.json_to_sheet(sheet);
 const wb = XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb,ws,"OtherCharges");

 const buf = XLSX.write(wb,{bookType:"xlsx",type:"array"});
 saveAs(new Blob([buf]),"Other_Charges_Report.xlsx");
};



/* ================= UI ================= */
return(
<div className="oc-page">

{/* HEADER */}
<div className="oc-header">

<button className="oc-btn back" onClick={()=>navigate(-1)}>
← Back
</button>

<h2 className="oc-title">Other Charges Report</h2>

<button className="oc-btn export" onClick={exportExcel}>
Export Excel
</button>

</div>


{/* FILTER BAR */}
<div className="oc-filter">

<div className="oc-search">
<span>🔍</span>
<input
type="text"
placeholder="Search invoice / customer / mobile..."
value={search}
onChange={e=>setSearch(e.target.value)}
/>
</div>

<div className="oc-dates">

<div className="oc-date">
<label>From</label>
<input type="date" value={from} onChange={e=>setFrom(e.target.value)} />
</div>

<div className="oc-date">
<label>To</label>
<input type="date" value={to} onChange={e=>setTo(e.target.value)} />
</div>

</div>

</div>



{/* TABLE */}
<div className="oc-table-wrap">

<table className="oc-table">

<thead>
<tr>
<th>#</th>
<th>Invoice No</th>
<th className="oc-left">Customer Name</th>
<th>Net Amount</th>
<th>Loading Charges</th>
<th>Unloading Charges</th>
<th>Freight Charges</th>
</tr>
</thead>

<tbody>

{loading ? (
<tr>
<td colSpan="7" className="oc-msg">Loading...</td>
</tr>
) : error ? (
<tr>
<td colSpan="7" className="oc-msg">{error}</td>
</tr>
) : rows.length===0 ? (
<tr>
<td colSpan="7" className="oc-msg">No data found</td>
</tr>
) : (
<>
{rows.map((r,i)=>(
<tr key={r.invoice_no || i}>
<td>{i+1}</td>
<td
  className="tc-link"
  onClick={()=>navigate(`/invoice-view/${r.invoice_no}`)}
>
  {r.invoice_no}
</td>
<td className="oc-left">{r.customer_name}</td>
<td>{money(r.net_amount)}</td>
<td>{money(r.loading_charges)}</td>
<td>{money(r.unloading_charges)}</td>
<td>{money(r.other_charges)}</td>
</tr>
))}

<tr className="oc-total">
<td colSpan="3">TOTAL</td>
<td>Net:{money(totals.net)}</td>
<td>Loading:{money(totals.load)}</td>
<td>Unloading:{money(totals.unload)}</td>
<td>Freight:{money(totals.other)}</td>
</tr>
</>
)}

</tbody>
</table>

</div>
</div>
);
}