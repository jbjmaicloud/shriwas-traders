import { useEffect, useState } from "react";
import "./StockView.css";

export default function StockView(){

const [list,setList]=useState([]);
const [search,setSearch]=useState("");

useEffect(()=>{
 fetch("https://api.mahayashada.org/shrivas/api/dashboard/stock")
 .then(r=>r.json())
 .then(d=>d.success && setList(d.data));
},[]);


/* ===== SEARCH FILTER ===== */
const filtered = list.filter(p =>
 `${p.product_name} ${p.product_display_name} ${p.brand} ${p.size}`
 .toLowerCase()
 .includes(search.toLowerCase())
);


/* ===== EXPORT EXCEL ===== */
const exportExcel = () => {

 const headers = ["Name","Display Name","Brand","Size","Stock"];

 const rows = filtered.map(p=>[
  p.product_name,
  p.product_display_name,
  p.brand,
  p.size,
  p.available_count
 ]);

 let csvContent =
  "data:text/csv;charset=utf-8,"
  + [headers,...rows].map(e=>e.join(",")).join("\n");

 const link = document.createElement("a");
 link.href = encodeURI(csvContent);
 link.download = "Stock_Report.csv";
 link.click();
};


/* ===== BACK BUTTON ===== */
const goBack = () => window.history.back();


return(
<div className="stock-page">

{/* ===== HEADER ===== */}
<div className="stock-header">

<button className="back-btn" onClick={goBack}>
 ← Back
</button>

<h2 className="title1">Stock Inventory</h2>

<button className="export-btn1" onClick={exportExcel}>
 Export Excel
</button>

</div>


{/* ===== SEARCH ===== */}
<div className="search-wrap">
<input
placeholder="🔍 Search product name, brand, size..."
value={search}
onChange={e=>setSearch(e.target.value)}
className="stock-search"
/>
</div>


{/* ===== TABLE ===== */}
<div className="table-container">

<table className="stock-table">

<thead>
<tr>
<th>#</th>
<th>Product Name</th>
<th>Display Name</th>
<th>Brand</th>
<th>Size</th>
<th>Stock</th>
</tr>
</thead>

<tbody>
{filtered.map((p,i)=>(
<tr key={p.product_id}>
<td>{i+1}</td>
<td>{p.product_name}</td>
<td>{p.product_display_name}</td>
<td>{p.brand}</td>
<td>{p.size}</td>
<td className={p.available_count<10?"low":""}>
{p.available_count}
</td>
</tr>
))}
</tbody>

</table>
</div>

</div>
);
}