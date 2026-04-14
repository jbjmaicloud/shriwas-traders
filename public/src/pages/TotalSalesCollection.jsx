import { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import "./TotalCollection.css";

export default function TotalSalesCollection(){

const navigate = useNavigate();

const [rows,setRows] = useState([]);
const [loading,setLoading] = useState(true);
const [error,setError] = useState(null);

const [search,setSearch] = useState("");
const [from,setFrom] = useState("");
const [to,setTo] = useState("");

const debounceRef = useRef(null);


/* ================= FORMAT ================= */

const money = v => Number(v || 0).toLocaleString("en-IN");


/* ================= FETCH DATA ================= */

const loadData = async (showLoader=true)=>{

if(showLoader && rows.length===0){
setLoading(true);
}

try{

const params = new URLSearchParams();

if(search) params.append("search",search);
if(from) params.append("from",from);
if(to) params.append("to",to);

const res = await fetch(
`https://api.mahayashada.org/shrivas/api/dashboard/sales-collection?${params}`
);

if(!res.ok) throw new Error("Server error");

const data = await res.json();

if(data.success){
setRows(data.rows || []);
}else{
throw new Error("Invalid response");
}

}catch(err){
console.error(err);
setError("Failed to load data");
}

setLoading(false);

};


/* ================= SMOOTH SEARCH ================= */

useEffect(()=>{

if(debounceRef.current){
clearTimeout(debounceRef.current);
}

debounceRef.current = setTimeout(()=>{
loadData(false);
},400);

return ()=>clearTimeout(debounceRef.current);

},[search,from,to]);


/* ================= FIRST LOAD ================= */

useEffect(()=>{
loadData(true);
},[]);



/* ================= TOTALS ================= */

const totals = useMemo(()=>{

return rows.reduce((acc,r)=>{

const net = +r.net_amount || 0;
const paid = +r.amount_paid || 0;
const pending = +r.pending_amount || 0;

const load = +r.loading_charges || 0;
const unload = +r.unloading_charges || 0;
const freight = +r.other_charges || 0;

acc.net += net;
acc.paid += paid;
acc.pending += pending;

acc.loading += load;
acc.unloading += unload;
acc.freight += freight;

return acc;

},{
net:0,
paid:0,
pending:0,
loading:0,
unloading:0,
freight:0
});

},[rows]);



/* ================= EXPORT EXCEL ================= */

const exportExcel = ()=>{

if(!rows.length) return alert("No data to export");

const sheetData = rows.map(r=>({

Invoice:r.invoice_no,
Customer:r.customer_name,
Address:r.customer_address,

Net:r.net_amount,
Paid:r.amount_paid,
Pending:r.pending_amount,

Loading:r.loading_charges,
Unloading:r.unloading_charges,
Freight:r.other_charges

}));

sheetData.push({

Invoice:"TOTAL",
Customer:"",
Address:"",

Net:totals.net,
Paid:totals.paid,
Pending:totals.pending,

Loading:totals.loading,
Unloading:totals.unloading,
Freight:totals.freight

});

const ws = XLSX.utils.json_to_sheet(sheetData);
const wb = XLSX.utils.book_new();

XLSX.utils.book_append_sheet(wb,ws,"Sales");

const buffer = XLSX.write(wb,{
bookType:"xlsx",
type:"array"
});

saveAs(
new Blob([buffer],{
type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
}),
"Sales_Collection_Report.xlsx"
);

};



/* ================= EXPORT PDF ================= */

const exportPDF = () => {

  if(!rows.length){
  alert("No data to export");
  return;
  }
  
  /* ================= INIT PDF ================= */
  
  const doc = new jsPDF({
  orientation:"landscape",
  unit:"mm",
  format:"a4"
  });
  
  /* ================= TITLE ================= */
  
  doc.setFontSize(16);
  doc.setFont("helvetica","bold");
  doc.text("Sales Collection Report",14,14);
  
  doc.setFontSize(10);
  doc.setFont("helvetica","normal");
  doc.text("Amount in INR",14,20);
  
  
  /* ================= TABLE DATA ================= */
  
  const tableRows = rows.map(r=>[
  r.invoice_no,
  r.customer_name,
  r.customer_address || "",
  money(r.net_amount),
  money(r.amount_paid),
  money(r.pending_amount),
  money(r.loading_charges),
  money(r.unloading_charges),
  money(r.other_charges)
  ]);
  
  
  /* ================= MAIN TABLE ================= */
  
  autoTable(doc,{
    startY:24,
    margin:{left:10,right:10},
    
    head:[[
    "Invoice",
    "Customer",
    "Address",
    "Net",
    "Paid",
    "Pending",
    "Loading",
    "Unloading",
    "Freight"
    ]],
    
    body:tableRows,
    
    theme:"grid",
    
    styles:{
    fontSize:8,
    cellPadding:2,
    overflow:"linebreak",
    valign:"middle"
    },
    
    headStyles:{
    fillColor:[41,64,129],
    textColor:255,
    fontStyle:"bold",
    halign:"center"
    },
    
    alternateRowStyles:{
    fillColor:[245,247,250]
    },
    
    columnStyles:{
    
    0:{cellWidth:40,halign:"left"},   // Invoice
    1:{cellWidth:35,halign:"left"},   // Customer
    2:{cellWidth:75,halign:"left"},   // Address
    
    3:{cellWidth:18,halign:"right"},
    4:{cellWidth:18,halign:"right"},
    5:{cellWidth:18,halign:"right"},
    6:{cellWidth:18,halign:"right"},
    7:{cellWidth:18,halign:"right"},
    8:{cellWidth:18,halign:"right"}
    
    }
    
    });
  
  /* ================= TOTAL ROW ================= */
  
  autoTable(doc,{
    startY:doc.lastAutoTable.finalY + 5,
    
    body:[[
    {content:"TOTAL",colSpan:3,styles:{halign:"left"}},
    money(totals.net),
    money(totals.paid),
    money(totals.pending),
    money(totals.loading),
    money(totals.unloading),
    money(totals.freight)
    ]],
    
    theme:"grid",
    
    styles:{
    fontSize:10,
    fontStyle:"bold",
    cellPadding:3
    },
    
    columnStyles:{
    3:{halign:"right"},
    4:{halign:"right"},
    5:{halign:"right"},
    6:{halign:"right"},
    7:{halign:"right"},
    8:{halign:"right"}
    }
    
    });
  
  
  /* ================= SAVE FILE ================= */
  
  doc.save("Sales_Collection_Report.pdf");
  
  };
/* ================= STATES ================= */

if(loading){
return <div className="tc-loading">Loading report...</div>;
}

if(error){
return <div className="tc-loading">{error}</div>;
}



/* ================= UI ================= */

return(

<div className="tc-page">

<div className="tc-header">

<button
className="tc-btn tc-back"
onClick={()=>navigate(-1)}
>
← Back
</button>

<h2 className="tc-title">
Total Sales
</h2>

<div>

<button
className="tc-btn tc-export"
onClick={exportExcel}
>
Export Excel
</button>



</div>

</div>



<div className="tc-filters">

<input
type="text"
placeholder="Search invoice / customer / mobile..."
value={search}
onChange={(e)=>setSearch(e.target.value)}
/>

<input
type="date"
value={from}
onChange={(e)=>setFrom(e.target.value)}
/>

<input
type="date"
value={to}
onChange={(e)=>setTo(e.target.value)}
/>

<button onClick={()=>loadData(true)}>
Search
</button>

</div>



<table className="tc-table">

<thead>

<tr>

<th>Invoice No</th>
<th>Customer Name</th>
<th>Place Of Supply</th>

<th>Net Amount</th>
<th>Paid Amount</th>
<th>Pending Amount</th>

<th>Loading</th>
<th>Unloading</th>
<th>Freight</th>

</tr>

</thead>

<tbody>

{rows.length === 0 ? (

<tr>
<td colSpan="9" style={{textAlign:"center",padding:"30px"}}>
No sales found
</td>
</tr>

):( 

<>

{rows.map((r,i)=>(
<tr key={i}>

<td
className="tc-link"
onClick={()=>navigate(`/invoice-view/${r.invoice_no}`)}
>
{r.invoice_no}
</td>

<td>{r.customer_name}</td>
<td>{r.customer_address}</td>

<td>{money(r.net_amount)}</td>
<td>{money(r.amount_paid)}</td>
<td>{money(r.pending_amount)}</td>

<td>{money(r.loading_charges)}</td>
<td>{money(r.unloading_charges)}</td>
<td>{money(r.other_charges)}</td>

</tr>
))}

<tr className="tc-total">

<td colSpan="3">TOTAL</td>

<td>Net {money(totals.net)}</td>
<td>Paid {money(totals.paid)}</td>
<td>Pending {money(totals.pending)}</td>

<td>Loading {money(totals.loading)}</td>
<td>Unloading {money(totals.unloading)}</td>
<td>Freight {money(totals.freight)}</td>

</tr>

</>

)}

</tbody>

</table>

</div>

);

}