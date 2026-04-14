import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./PurchaseSearch.css";

export default function PurchaseSearch(){

const [q,setQ] = useState("");
const [rows,setRows] = useState([]);
const [loading,setLoading] = useState(false);
const [error,setError] = useState(null);

const navigate = useNavigate();


/* ================= SEARCH API ================= */

const search = useCallback(async(value)=>{

  if(!value.trim()){
    setRows([]);
    return;
  }

  try{
    setLoading(true);
    setError(null);

    const res = await fetch(
      `https://api.mahayashada.org/shrivas/api/purchase/search?q=${encodeURIComponent(value)}`
    );

    const json = await res.json();

    if(!json.success)
      throw new Error(json.message || "Search failed");

    setRows(json.data || []);

  }catch(err){
    console.error(err);
    setError("Failed to search. Try again.");
  }
  finally{
    setLoading(false);
  }

},[]);


/* ================= DEBOUNCE SEARCH ================= */

useEffect(()=>{
  const timer = setTimeout(()=>{
    search(q);
  },400);

  return ()=>clearTimeout(timer);

},[q,search]);


/* ================= UI ================= */

return(
<div className="ps-page">

<h1 className="ps-title">Purchase Report Center</h1>
<p className="ps-sub">Search by Bill No or Company Name</p>

{/* SEARCH */}
<div className="ps-search">

<input
placeholder="Type bill no or company..."
value={q}
onChange={e=>setQ(e.target.value)}
aria-label="Search purchases"
/>

<button onClick={()=>search(q)}>
Search
</button>

</div>


{/* RESULTS */}

<div className="ps-table">

<div className="ps-head">
<span>#</span>
<span>Bill No</span>
<span>Company</span>
<span>Date</span>
<span>Vehicle</span>
</div>


{loading && <div className="ps-msg">Searching...</div>}

{error && <div className="ps-msg error">{error}</div>}

{!loading && !error && rows.length===0 && q && (
<div className="ps-msg">No results found</div>
)}

{rows.map((r,i)=>(
<div
className="ps-row"
key={r.purchase_id}
onClick={()=>navigate(`/purchase-view/${r.purchase_id}`)}
>

<span data-label="#"> {i+1} </span>
<span data-label="Bill"> {r.bill_no} </span>
<span data-label="Company"> {r.company_name} </span>
<span data-label="Date"> {r.bill_date?.slice(0,10)} </span>
<span data-label="Vehicle"> {r.vehicle_no || "-"} </span>

</div>
))}

</div>

</div>
);
}