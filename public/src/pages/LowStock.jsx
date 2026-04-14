import { useEffect, useState, useMemo } from "react";
import "./LowStock.css";

export default function LowStock(){

const [list,setList] = useState([]);
const [loading,setLoading] = useState(true);
const [search,setSearch] = useState("");

/* ================= FETCH ================= */

useEffect(()=>{

const controller = new AbortController();

const load = async()=>{

try{

const res = await fetch(
"https://api.mahayashada.org/shrivas/api/dashboard/low-stock",
{ signal: controller.signal }
);

const json = await res.json();

if(json?.success){
setList(json.data || []);
}

}catch(err){

if(err.name !== "AbortError"){
console.error("Low stock fetch error:",err);
}

}
finally{
setLoading(false);
}

};

load();

return ()=> controller.abort();

},[]);


/* ================= FILTER ================= */

const filtered = useMemo(()=>{

if(!search.trim()) return list;

const term = search.toLowerCase().replace(/\s+/g,"");

return list.filter(p=>{

const name = `${p.product_name || ""} ${p.size || ""}`
.toLowerCase()
.replace(/\s+/g,"");

const brand = (p.brand || "")
.toLowerCase()
.replace(/\s+/g,"");

const size = (p.size || "")
.toLowerCase()
.replace(/\s+/g,"");

return (
name.includes(term) ||
brand.includes(term) ||
size.includes(term)
);

});

},[list,search]);


/* ================= BACK ================= */

const goBack = ()=> window.history.back();


/* ================= EXPORT ================= */

const exportExcel = ()=>{

if(!filtered.length) return;

const headers = ["Product","Brand","Size","Stock"];

const rows = filtered.map(p=>[
`${p.product_name} ${p.size}`,
p.brand || "",
p.size || "",
p.available_count
]);

const csvContent =
"data:text/csv;charset=utf-8," +
[headers,...rows]
.map(e=>e.join(","))
.join("\n");

const link = document.createElement("a");

link.href = encodeURI(csvContent);
link.download = "Low_Stock_Report.csv";
link.click();

};


/* ================= UI ================= */

return(

<div className="low-page">

<div className="low-header">

<button className="back-btn" onClick={goBack}>
← Back
</button>

<h2 className="title">
⚠ Low Stock Alert
</h2>

<button
className="export-btn"
onClick={exportExcel}
disabled={!filtered.length}
>
Export Excel
</button>

</div>


{/* SEARCH */}

<div className="low-search-wrapper">

<span className="low-search-icon">🔍</span>

<input
type="text"
placeholder="Search product, brand or size..."
value={search}
maxLength={40}
onChange={(e)=>{
setSearch(e.target.value.replace(/^\s+/,""));
}}
/>

</div>


{/* TABLE */}

<div className="table-container">

{loading && (
<div className="loading-box">
Loading low stock products...
</div>
)}

{!loading && filtered.length > 0 && (

<table className="low-table">

<thead>
<tr>
<th>#</th>
<th>Product Name</th>
<th>Brand</th>
<th>Size</th>
<th>Stock Count</th>
</tr>
</thead>

<tbody>

{filtered.map((p,i)=>(
<tr key={p.product_id || i}>

<td>{i+1}</td>

<td>
{p.product_name} {p.size}
</td>

<td>{p.brand}</td>

<td>{p.size}</td>

<td className="danger">
{p.available_count}
</td>

</tr>
))}

</tbody>

</table>

)}

{!loading && filtered.length === 0 && (

<div className="empty-box">
No matching products found
</div>

)}

</div>

</div>

);

}