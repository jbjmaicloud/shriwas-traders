import { useEffect,useState } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import "./TodayNewCustomers.css";

export default function TodayNewCustomers(){

const navigate = useNavigate();

const [rows,setRows] = useState([]);
const [loading,setLoading] = useState(true);
const [error,setError] = useState(null);


/* ================= DATE FORMAT ================= */

const formatDate = (d)=>{
if(!d) return "-";
return new Date(d).toLocaleDateString("en-GB"); // 16/03/2026
};


/* ================= FETCH ================= */

useEffect(()=>{

const load = async()=>{

try{

const res = await fetch(
"https://api.mahayashada.org/shrivas/api/dashboard/details?type=newCustomers"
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
setError("Failed to load customers");
}
finally{
setLoading(false);
}

};

load();

},[]);


/* ================= EXPORT ================= */

const exportExcel = ()=>{

if(!rows.length) return;

const data = rows.map(r=>({

Name: r.customer_name,
Mobile: r.customer_mobile,
Address: r.address || "-",
Invoice: r.invoice_no || "-",
Amount: r.net_amount || 0,
Date: formatDate(r.invoice_date)

}));

const ws = XLSX.utils.json_to_sheet(data);
const wb = XLSX.utils.book_new();

XLSX.utils.book_append_sheet(wb,ws,"NewCustomers");

const buffer = XLSX.write(wb,{
bookType:"xlsx",
type:"array"
});

saveAs(new Blob([buffer]),"New_Customers_Today.xlsx");

};


/* ================= STATES ================= */

if(loading)
return <div className="tnc-loading">Loading new customers...</div>;

if(error)
return <div className="tnc-loading">{error}</div>;


/* ================= UI ================= */

return(

<div className="tnc-page">

<div className="tnc-header">

<button
className="tnc-btn tnc-back"
onClick={()=>navigate(-1)}
>
← Back
</button>

<h2 className="tnc-title">
New Customers Today
</h2>

<button
className="tnc-btn tnc-export"
onClick={exportExcel}
>
Export Excel
</button>

</div>


<div className="tnc-table-wrap">

<table className="tnc-table">

<thead>

<tr>
<th>Customer Name</th>
<th>Mobile</th>
<th>Place Of Supply</th>
<th>Invoice No</th>
<th>Net Amount</th>
<th>Invoice Date</th>
</tr>

</thead>


<tbody>

{rows.length === 0 ? (

<tr>
<td colSpan="6" className="tnc-empty">
No new customers today
</td>
</tr>

) : (

rows.map((r,i)=>{

return(

<tr key={i}>

<td className="tnc-left">
{r.customer_name}
</td>

<td className="tnc-center">
{r.customer_mobile}
</td>

<td className="tnc-address">
{r.address || "-"}
</td>

<td
className="tc-link tnc-center"
onClick={()=>navigate(`/invoice-view/${r.invoice_no || "-"}`)}
>
{r.invoice_no || "-"}
</td>

<td className="tnc-center">
₹ {Number(r.net_amount || 0).toLocaleString("en-IN")}
</td>

<td className="tnc-center">
{formatDate(r.invoice_date)}
</td>

</tr>

)

})

)}

</tbody>

</table>

</div>

</div>

);

}