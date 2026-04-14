import { useEffect,useState,useMemo } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import "./AmountReceived.css";

export default function AmountReceivedToday(){

const navigate = useNavigate();

const [rows,setRows] = useState([]);
const [loading,setLoading] = useState(true);
const [error,setError] = useState(null);

/* ================= FORMAT ================= */

const money = v => `₹ ${(Number(v)||0).toLocaleString("en-IN")}`;


/* ================= FETCH ================= */

useEffect(()=>{

const load = async()=>{

try{

const res = await fetch(
"https://api.mahayashada.org/shrivas/api/dashboard/details?type=amountReceivedToday"
);

if(!res.ok) throw new Error();

const data = await res.json();

if(data.success){
setRows(data.rows || []);
}else{
throw new Error();
}

}catch{
setError("Failed to load data");
}
finally{
setLoading(false);
}

};

load();

},[]);


/* ================= TOTAL ================= */

const total = useMemo(()=>{
return rows.reduce((sum,r)=> sum + Number(r.amount||0),0);
},[rows]);



/* ================= EXPORT ================= */

const exportExcel = ()=>{

if(!rows.length) return alert("No data");

const data = rows.map(r=>({

Invoice:r.invoice_no,
Customer:r.customer_name,
Address:r.customer_address,
Amount:r.amount,
Mode:r.payment_mode,
Date:r.payment_date,
Source:r.source

}));

data.push({
Invoice:"TOTAL",
Customer:"",
Address:"",
Amount:total,
Mode:"",
Date:"",
Source:""
});

const ws = XLSX.utils.json_to_sheet(data);
const wb = XLSX.utils.book_new();

XLSX.utils.book_append_sheet(wb,ws,"Received");

const buf = XLSX.write(wb,{bookType:"xlsx",type:"array"});

saveAs(new Blob([buf]),"Amount_Received_Today.xlsx");

};

/* ================= MODE TOTAL ================= */

const modeTotals = useMemo(() => {

    const totals = {
      CASH: 0,
      UPI: 0,
      OTHER: 0
    };
  
    rows.forEach(r => {
  
      // ✅ CLEAN MODE PROPERLY
      const mode = (r.payment_mode || "")
        .toString()
        .trim()          // remove spaces
        .toUpperCase();  // normalize
  
      const amt = Number(r.amount || 0);
  
      if (mode === "CASH") {
        totals.CASH += amt;
      } 
      else if (mode === "UPI") {
        totals.UPI += amt;
      } 
      else if (["NEFT", "RTGS", "CHEQUE"].includes(mode)) {
        totals.OTHER += amt;
      } 
      else {
        // any unknown mode → also count in OTHER
        totals.OTHER += amt;
      }
  
    });
  
    return totals;
  
  }, [rows]);



/* ================= STATES ================= */

if(loading) return <div className="ar-load">Loading...</div>;
if(error) return <div className="ar-load">{error}</div>;


/* ================= UI ================= */

return(

<div className="ar-page">

{/* HEADER */}

<div className="ar-header">

<button
className="ar-btn ar-back"
onClick={()=>navigate(-1)}
>
← Back
</button>

<h2 className="ar-title">
Amount Received Today
</h2>

<button
className="ar-btn ar-export"
onClick={exportExcel}
>
Export Excel
</button>

</div>



{/* TABLE */}

<table className="ar-table">

<thead>
<tr>
<th>Invoice No</th>
<th>Customer Name</th>
<th>Place Of Supply</th>
<th>Amount</th>
<th>Payment Date</th>

</tr>
</thead>

<tbody>

{rows.length===0 ?(

<tr>
<td colSpan="7" className="ar-empty">
No payments today
</td>
</tr>

):( 

<>

{rows.map((r,i)=>(

<tr key={i}>

<td
className="ar-link"
onClick={()=>navigate(`/invoice-view/${r.invoice_no}`)}
>
{r.invoice_no}
</td>

<td>{r.customer_name}</td>
<td>{r.customer_address}</td>
<td>{money(r.amount)}</td>

<td>{r.payment_date}</td>


</tr>

))}

<tr className="ar-total">

<td colSpan="3">TOTAL</td>

<td>Received : {money(total)}</td>

<td colSpan="3"></td>

</tr>

</>

)}

</tbody>

</table>

{/* ================= MODE TOTAL DISPLAY ================= */}

<div className="ar-summary">

  <div className="ar-summary-box">
    <strong>Cash:</strong> {money(modeTotals.CASH)}
  </div>

  <div className="ar-summary-box">
    <strong>UPI:</strong> {money(modeTotals.UPI)}
  </div>

  <div className="ar-summary-box">
    <strong>Other:</strong> {money(modeTotals.OTHER)}
  </div>

</div>

</div>

);

}