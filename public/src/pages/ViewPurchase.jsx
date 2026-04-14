import { useEffect,useState } from "react";
import { useParams } from "react-router-dom";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useNavigate } from "react-router-dom";
import "./ViewPurchase.css";


export default function ViewPurchase(){

const { id } = useParams();

const [bill,setBill]=useState(null);
const [items,setItems]=useState([]);
const navigate = useNavigate();

/* ================= FETCH ================= */

useEffect(()=>{
fetch(`https://api.mahayashada.org/shrivas/api/purchase/${id}`)
.then(r=>r.json())
.then(d=>{
if(d.success){
setBill(d.bill);
setItems(d.items);
}
});
},[id]);

const formatDisplayDate = (date) => {
  if (!date) return "-";

  const d = new Date(date);

  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();

  return `${day}/${month}/${year}`;
};


/* ================= PDF ================= */

/* =====================================================
   COMMON PDF GENERATOR
===================================================== */
const generatePDF = () => {

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  let y = 15;
  const left = 14;
  const right = 196;

 /* ================= HEADER ================= */

doc.setFont("helvetica","bold");
doc.setFontSize(18);
doc.text("Shriwas Traders", left, y);

/* BILL NO RIGHT */
doc.setFontSize(11);
doc.text(`Bill No: ${bill.bill_no}`, right, y, { align: "right" });

y += 6;

/* ADDRESS */
doc.setFont("helvetica","normal");
doc.setFontSize(10);

doc.text("GRXW+RG9, Bidkar Ward, Sindhi Colony", left, y);
doc.text(
  `Date: ${formatDisplayDate(bill.bill_date)}`,
  right,
  y,
  { align: "right" }
);

y += 5;

doc.text("Hinganghat, Maharashtra – 442301", left, y);

y += 5;

doc.text("Mobile No: +91 9881737001", left, y);

y += 8;

/* PURCHASE BILL CENTER */
doc.setFont("helvetica","bold");
doc.setFontSize(15);
doc.text("PURCHASE BILL", 105, y, { align: "center" });

y += 4;

/* LINE BELOW TITLE */
doc.line(left, y, right, y);

y += 4;
/* ================= SUPPLIER ================= */

doc.setFont("helvetica","bold");
doc.setFontSize(11);
doc.text("Supplier Details", left, y);

y += 5;

doc.setFont("helvetica","normal");
doc.setFontSize(10);

doc.text(`Company Name: ${bill.company_name}`, left, y);
doc.text(`Vehicle No: ${bill.vehicle_no || "-"}`, 110, y);

y += 4;
   /* ================= ITEMS TABLE ================= */

   autoTable(doc,{
    startY:y,
    head:[["#", "Item", "UOM", "Qty", "Rate", "Amount"]],
    body:items.map((it,i)=>[
      i+1,
      `${it.product_name} ${it.size || ""}`,
      it.uom || "-",
      it.quantity,
      Number(it.purchase_price).toLocaleString("en-IN"),
      Number(it.total_amount).toLocaleString("en-IN")
      ]),
    styles:{
      fontSize:10,
      cellPadding:3,
      overflow:"linebreak"
    },
    headStyles:{
      fillColor:[0,0,0],
      textColor:255,
      fontStyle:"bold"
    },
    columnStyles:{

      0:{ halign:"center", cellWidth:12 },
      
      1:{ halign:"left", cellWidth:85 },
      
      2:{ halign:"center", cellWidth:18 },
      
      3:{ halign:"center", cellWidth:18 },
      
      4:{ halign:"center", cellWidth:28 },
      
      5:{ halign:"center", cellWidth:28 }
      
      }
  });

/* move cursor just below table */
y = doc.lastAutoTable.finalY + 4;

//* ================= ITEMS TOTAL RIGHT ================= */

doc.setFont("helvetica","bold");
doc.setFontSize(11);

doc.text(
  `Items Total : Rs. ${itemsTotal.toFixed(2)}`,
  right,
  y,
  {align:"right"}
);

y += 4;

/* ================= LINE ================= */

doc.line(left,y,right,y);

y += 4;


/* ================= CHARGES ROW ================= */

doc.setFont("helvetica","bold");
doc.setFontSize(11);

doc.text(
  `Freight Charges : Rs. ${Number(bill.freight_charges || 0).toFixed(2)}`,
  left,
  y
);

doc.text(
  `Hamali Charges : Rs. ${Number(bill.hamali_charges || 0).toFixed(2)}`,
  90,
  y
);

doc.text(
  `Other Charges : Rs. ${Number(bill.other_expenses || 0).toFixed(2)}`,
  150,
  y
);

y += 10;


/* ================= GRAND TOTAL ================= */

doc.setFont("helvetica","bold");
doc.setFontSize(14);

doc.text(
  `Grand Total : Rs. ${grandTotal.toFixed(2)}`,
  right,
  y,
  {align:"right"}
);

y += 5;

doc.line(left,y,right,y);

y += 6;


/* ================= REMARKS ================= */

if(bill.remarks){

  doc.setFont("helvetica","bold");
  doc.setFontSize(11);
  doc.text("Remarks:",left,y);

  y += 6;

  doc.setFont("helvetica","normal");

  const lines = doc.splitTextToSize(bill.remarks,170);
  doc.text(lines,left,y);

  y += lines.length*6 + 4;

}

    /* ================= FOOTER ================= */
  
    doc.setFontSize(10);
    doc.setFont("helvetica","italic");
  
    doc.text(
      "This is a system generated purchase bill.",
      left,
      285
    );


  return doc;
};
  
  
   /* ================= DOWNLOAD ================= */

const downloadPDF = () => {

  const doc = generatePDF();

  const safeCompany = (bill.company_name || "Purchase")
    .trim()
    .replace(/\s+/g,"_")
    .replace(/[^a-zA-Z0-9_]/g,"");

  doc.save(`${safeCompany}_${bill.bill_no}.pdf`);
};


/* ================= PRINT ================= */

const printPDF = () => {

  const doc = generatePDF();

  const blob = doc.output("blob");
  const url = URL.createObjectURL(blob);

  const win = window.open(url);

  if(win){
    win.onload = () => {
      win.focus();
      win.print();
    };
  }

};


/* ================= LOADING ================= */

if(!bill) return <div className="vp-msg">Loading...</div>;


const itemsTotal = items.reduce(
  (sum,i)=> sum + Number(i.total_amount || 0),
  0
  );
  
  const freight = Number(bill.freight_charges || 0);
  const hamali = Number(bill.hamali_charges || 0);
  const other = Number(bill.other_expenses || 0);
  
  const grandTotal = itemsTotal + freight + hamali + other;


/* ================= UI ================= */

return (
  <div className="vp-page">
  
  {/* ================= HEADER ================= */}
  
  <div className="vp-header">
  <button
className="tnc-btn tnc-back"
onClick={()=>navigate(-1)}
>
← Back
</button>

  
  <div className="vp-left">
  <h1>Shriwas Traders</h1>
  
  <div className="vp-address">
  GRXW+RG9, Bidkar Ward, Sindhi Colony<br/>
  Hinganghat, Maharashtra – 442301
  </div>
  
  <div className="vp-mobile">
  Mobile No: +91 9881737001
  </div>
  </div>
  
  <div className="vp-right">
  <div><b>Bill No:</b> {bill.bill_no}</div>
  <div><b>Date:</b> {formatDisplayDate(bill.bill_date)}</div>
  </div>
  
  </div>
  
  
  {/* ================= TITLE ================= */}
  
  <div className="vp-title">
  PURCHASE BILL
  </div>
  
  
  {/* ================= SUPPLIER ================= */}
  
  <div className="vp-section">Supplier Details</div>
  
  <div className="vp-supplier">
  
  <div>
  <b>Company Name:</b> {bill.company_name}
  </div>
  
  <div>
  <b>Vehicle No:</b> {bill.vehicle_no || "-"}
  </div>
  
  </div>
  
  
  {/* ================= TABLE ================= */}
  
  <table className="vp-table">
  
  <thead>
  <tr>
  <th>#</th>
<th className="l">Item</th>
<th className="c">UOM</th>
<th className="c">Qty</th>
<th className="r">Rate</th>
<th className="r">Amount</th>
  </tr>
  </thead>
  
  <tbody>
  
  {items.map((it,i)=>{
  
  const rate = Number(it.purchase_price) || 0;
  const qty = Number(it.quantity) || 0;
  const amount = Number(it.total_amount) || 0;
  
  return (
    <tr key={it.product_id || i}>

    <td className="c">
    {i+1}
    </td>
    
    <td className="l">
    {it.product_name} {it.size || ""}
    </td>
    
    <td className="c">
    {it.uom || "-"}
    </td>
    
    <td className="c">
    {qty}
    </td>
    
    <td className="r">
    ₹ {rate.toLocaleString("en-IN")}
    </td>
    
    <td className="r">
    ₹ {amount.toLocaleString("en-IN")}
    </td>
    
    </tr>
  );
  
  })}
  
  </tbody>
  
  </table>
  
  
  {/* ================= TOTAL SECTION ================= */}
  
  <div className="vp-items-total">
  <b>Items Total :</b> ₹{itemsTotal.toLocaleString("en-IN")}
  </div>
  
  <div className="vp-charges">
  
  <div className="vp-charge">
  <b>Freight :</b> ₹ {Number(bill.freight_charges || 0).toFixed(2)}
  </div>
  
  <div className="vp-charge">
  <b>Hamali :</b> ₹ {Number(bill.hamali_charges || 0).toFixed(2)}
  </div>
  
  <div className="vp-charge">
  <b>Other :</b> ₹ {Number(bill.other_expenses || 0).toFixed(2)}
  </div>
  
  </div>
  
  <div className="vp-grand">
  Grand Total : ₹ {grandTotal.toFixed(2)}
  </div>
  
  
  {/* ================= REMARKS ================= */}
  
  <div className="vp-remarks">
  
  <div className="vp-section">Remarks</div>
  
  <div className="vp-remark-text">
  {bill.remarks?.trim() || "Nil"}
  </div>
  
  </div>
  
  
  {/* ================= ACTION ================= */}
  
  <div className="vp-action">
  
  <button
  className="vp-btn"
  onClick={downloadPDF}
  >
  Download PDF
  </button>
  
  <button
  className="vp-btn print"
  onClick={printPDF}
  >
  Print
  </button>
  
  </div>
  
  </div>
  );
}