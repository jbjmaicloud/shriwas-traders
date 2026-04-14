import { useEffect, useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Swal from "sweetalert2";
import { useParams } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import "./ViewInvoice.css";

export default function ViewInvoice({ data: passedData }) {
  const navigate = useNavigate();
const { invoiceNo } = useParams();

const [data,setData] = useState(passedData || null);
const [loading,setLoading] = useState(!passedData);
const [error,setError] = useState(null);

const [payments,setPayments] = useState([]);
const [payAmount,setPayAmount] = useState("");
const [payMode,setPayMode] = useState("CASH");
const [payLoading,setPayLoading] = useState(false);
const [payRemark,setPayRemark] = useState("");
const [upiId,setUpiId] = useState("");

const formatDisplayDate = (date) => {
  if (!date) return "-";

  const d = new Date(date);

  const day = String(d.getDate()).padStart(2,"0");
  const month = String(d.getMonth()+1).padStart(2,"0");
  const year = d.getFullYear();

  return `${day}/${month}/${year}`;
};

/* ================= FETCH INVOICE ================= */
useEffect(()=>{

  if(passedData){
    setData(passedData);

    const pay =
      passedData.payments ??
      passedData.invoice?.payments ??
      passedData.payment_history ??
      [];

    setPayments(Array.isArray(pay) ? pay : []);
    setLoading(false);
    return;
  }

  

  const fetchInvoice = async()=>{
    try{
      const res = await fetch(
        `https://api.mahayashada.org/shrivas/api/invoice/${invoiceNo}`
      );

      const json = await res.json();

      if(json.success){

        const invoiceData = json.data || json;

        setData(invoiceData);

        const pay =
          invoiceData.payments ??
          invoiceData.invoice?.payments ??
          invoiceData.payment_history ??
          [];

        setPayments(Array.isArray(pay) ? pay : []);

      } else {
        setError("Invoice not found");
      }

    }catch(err){
      console.error(err);
      setError("Server error");
    }
    finally{
      setLoading(false);
    }
  };

  if(invoiceNo)
    fetchInvoice();

},[invoiceNo, passedData]);

/* ================= DEFAULT PAYMENT AMOUNT ================= */

useEffect(() => {
  if (data?.invoice?.pending_amount !== undefined) {
    setPayAmount(data.invoice.pending_amount);
  }
}, [data]);




/* ================= SAFE RENDER ================= */

if(loading)
  return <div className="vi-msg">Loading invoice...</div>;

if(error)
  return <div className="vi-msg error">{error}</div>;

if(!data || !data.invoice)
  return <div className="vi-msg">Invoice not found</div>;



/* ================= SAFE DATA ================= */

const inv   = data.invoice;
const items = data.items || [];

/* ================= PAYMENT HISTORY ================= */

const allPayments = Array.isArray(payments) ? payments : [];

/* ================= PAYMENT MODE TOTALS ================= */

let cash = 0;
let upi = 0;
let neft = 0;
let rtgs = 0;
let cheque = 0;

allPayments.forEach(p => {

  const mode = (p.payment_mode || p.mode || "").toUpperCase();

  if(mode === "CASH") cash += Number(p.amount);
  if(mode === "UPI") upi += Number(p.amount);
  if(mode === "NEFT") neft += Number(p.amount);
  if(mode === "RTGS") rtgs += Number(p.amount);
  if(mode === "CHEQUE") cheque += Number(p.amount);

});







/* ================= MERGED PAYMENTS ================= */




/* ================= AMOUNT WORDS ================= */

const amountWords = (num)=>{
if(!num) return "";

const ones=["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
const tens=["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];

const convert=(n)=>{
let str="";
if(n>99){ str+=ones[Math.floor(n/100)]+" Hundred "; n%=100; }
if(n>19){ str+=tens[Math.floor(n/10)]+" "; n%=10; }
if(n>0){ str+=ones[n]+" "; }
return str;
};

let number=Math.floor(num);
let out="";

const crore=Math.floor(number/10000000);
number%=10000000;

const lakh=Math.floor(number/100000);
number%=100000;

const thousand=Math.floor(number/1000);
number%=1000;

if(crore) out+=convert(crore)+"Crore ";
if(lakh) out+=convert(lakh)+"Lakh ";
if(thousand) out+=convert(thousand)+"Thousand ";
if(number) out+=convert(number);

return out+"Rupees Only";
};



/* ================= ADD PAYMENT ================= */

const addPayment = async () => {

  const amount = Number(payAmount);

  /* ===== VALIDATIONS ===== */

  if (!amount || amount <= 0) {
    return Swal.fire("Enter valid payment amount");
  }

  if (amount > Number(inv.pending_amount)) {
    return Swal.fire(
      `Payment cannot exceed pending amount ₹${inv.pending_amount}`
    );
  }

  if (!payMode) {
    return Swal.fire("Select payment mode");
  }

  /* ✅ CONFIRM ALERT (SAME AS QUICK INVOICE) */
  const confirm = await Swal.fire({
    title: "Confirm Payment",
    html: `Do you want to add <b>₹ ${amount.toLocaleString("en-IN")}</b>?`,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Yes, Add",
    cancelButtonText: "Cancel",
    confirmButtonColor: "#16a34a",
    cancelButtonColor: "#dc2626"
  });

  if (!confirm.isConfirmed) return;

  try {

    setPayLoading(true);

    const response = await fetch(
      "https://api.mahayashada.org/shrivas/api/invoice/add-payment",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          invoiceNo: inv.invoice_no,
          amount,
          paymentMode: payMode,
          remarks: payRemark || null
        })
      }
    );

    const result = await response.json();

    /* ===== SUCCESS ===== */

    if (response.ok && result.success) {

      // Reload latest invoice
      const reloadRes = await fetch(
        `https://api.mahayashada.org/shrivas/api/invoice/${inv.invoice_no}`
      );

      const reloadData = await reloadRes.json();
      const updatedData = reloadData.data || reloadData;

      setData(updatedData);
      setPayments(updatedData.payments || []);

      // Reset fields
      setPayAmount("");
      setPayRemark("");
      setUpiId("");
      setPayMode("CASH");

      /* ✅ SUCCESS ALERT */
      Swal.fire({
        icon: "success",
        title: "Payment Added",
        timer: 1200,
        showConfirmButton: false
      });

    } else {
      Swal.fire("Error", result.message || "Payment failed", "error");
    }

  } catch (error) {

    console.error("Payment Error:", error);

    Swal.fire("Error", "Server error", "error");

  } finally {
    setPayLoading(false);
  }
};

  


/* =====================================================
   COMMON PDF GENERATOR
===================================================== */
const generatePDF = () => {

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  // SINGLE DECLARATION ONLY
  const pageWidth = doc.internal.pageSize.getWidth();
  const left = 12;
  const right = pageWidth - 14;
  const col = [14, 70, 120, 170]; // <-- ADD THIS BACK

  let y = 16;

  /* ================= HEADER ================= */

doc.setFont("helvetica", "bold");
doc.setFontSize(14);

// Company Name
doc.text("Shriwas Traders", left, y);

// Center - Delivery Challan (ADDED)
doc.setFontSize(10);
doc.text("DELIVERY CHALLAN", pageWidth / 2, y, { align: "center" });

// Right Side Invoice (Simple Format - No Gap)
doc.setFont("helvetica", "normal");
doc.setFontSize(11);

doc.text(
  `Invoice No: ${inv.invoice_no}`,
  right,
  y,
  { align: "right" }
);

y += 6;

doc.text(
  `Date: ${formatDisplayDate(inv.invoice_date)}`,
  right,
  y,
  { align: "right" }
);

// LEFT SIDE ADDRESS STARTS IMMEDIATELY BELOW COMPANY NAME
doc.setFontSize(10);

const addressLines = [
  "GRXW+RG9, Bidkar Ward, Sindhi Colony,",
  "Hinganghat, Maharashtra – 442301",
  "Mobile No. +91 9881737001, +91 9881737003"
];

// Reset Y to just below company name (no big gap)
let addressY = y - 6;

addressLines.forEach(line => {
  doc.text(line, left, addressY + 6);
  addressY += 6;
});

// Now move Y exactly below Mobile No
y = addressY + 2;

// Line immediately after Mobile No (NO EXTRA GAP)
doc.line(left, y, right, y);

y += 5;

/* ================= CUSTOMER DETAILS ================= */

doc.setFont("helvetica", "bold");
doc.setFontSize(11);
doc.text("Customer Details", left, y);

y += 6;

doc.setFont("helvetica", "normal");
doc.setFontSize(10);

/* ROW 1 : NAME + MOBILE + VEHICLE */

doc.text(`Name: ${inv.customer_name}`, left, y);
doc.text(`Mobile: ${inv.customer_mobile}`, 90, y);
doc.text(`Vehicle: ${inv.vehicle_no || "-"}`, 150, y);

y += 5;

/* ADDRESS */

const addr = doc.splitTextToSize(
  `Address: ${inv.customer_address || "-"}`,
  180
);

doc.text(addr, left, y);

/* Move exactly below address */

y += addr.length * 4;

/* LINE */

doc.line(left, y, right, y);

/* SMALL GAP BEFORE TABLE */

y += 2;

/* ================= ITEMS TABLE ================= */

/* ================= ITEMS TABLE ================= */

autoTable(doc,{

  startY: y,
  
  head:[[
    "#",
    "Item",
    "Qty",
    "Unit",
    "Rate",
    "Amount"
    ]],
  
    body: items.map((it,i)=>[
      i+1,
      `${it.product_name || ""} ${it.size || ""}`,
      it.quantity,
      it.uom || "-",
      it.rate,
      it.total_amount
      ]),
  
  styles:{
  fontSize:9,
  cellPadding:2,
  halign:"center"
  },
  
  headStyles:{
  fillColor:[0,0,0],
  textColor:255,
  fontStyle:"bold",
  halign:"center"
  },
  
  columnStyles:{
    0:{halign:"center",cellWidth:10},
    1:{halign:"left",cellWidth:70},
    2:{halign:"center",cellWidth:20}, // Qty
    3:{halign:"center",cellWidth:20}, // UOM
    4:{halign:"center",cellWidth:30},
    5:{halign:"center",cellWidth:30}
    }
  
  });
  
  y = doc.lastAutoTable.finalY + 8;


/* ================= OTHER CHARGES ================= */

doc.setFont("helvetica", "bold");
doc.text("Other Charges", left, y);
y += 6;

doc.setFont("helvetica", "normal");

doc.text(`Loading Charges: ${inv.loading_charges}`, left, y);
doc.text(`Unloading Charges: ${inv.unloading_charges}`, 80, y);
doc.text(`Freight Charges: ${inv.other_expenses}`, 150, y);

y += 4;

// LINE immediately after Other Charges
doc.line(left, y, right, y);
y += 4;



/* ================= TOTAL SECTION ================= */

doc.setFont("helvetica","bold");
doc.setFontSize(11);

/* LEFT - DISCOUNT */
doc.text(
  `Discount : Rs. ${inv.discount_amount || 0}`,
  left,
  y
);

/* CENTER - TOTAL (SHIFT LEFT) */
const centerX = 98;   // पहले 105 था → अब थोड़ा left

doc.text(
  `Total : Rs. ${inv.net_amount}`,
  centerX,
  y,
  { align:"center" }
);

/* RIGHT - AMOUNT IN WORDS (MORE SPACE) */

const blockWidth = 80;   // पहले 70 था → space बढ़ाया
const startX = right - blockWidth;

const label = "In Words:";
const labelWidth = doc.getTextWidth(label) + 2;

const fullText = amountWords(inv.net_amount);

let valueLines = doc.splitTextToSize(
  fullText,
  blockWidth - labelWidth
);

/* FORCE MAX 2 LINES */
if (valueLines.length > 2) {
  valueLines = [
    valueLines.slice(0, valueLines.length - 1).join(" "),
    valueLines[valueLines.length - 1]
  ];
}

/* PRINT */

// LABEL
doc.setFont("helvetica","bold");
doc.text(label, startX, y);

// VALUE
doc.setFont("helvetica","normal");
doc.text(valueLines[0], startX + labelWidth, y);

// SECOND LINE
if (valueLines[1]) {
  doc.text(valueLines[1], startX + labelWidth, y + 5);
}

/* MOVE CURSOR */
y += (valueLines.length * 5) + 4;

 

/* ================= BILLING SUMMARY ================= */

doc.setFont("helvetica","bold");
doc.setFontSize(11);
doc.text("Billing Summary", left, y);

y += 4;
doc.line(left, y, right, y);
y += 6;

doc.setFont("helvetica","normal");
doc.setFontSize(10);

/* ===== FIXED COLUMN POSITIONS ===== */
const col1 = left;   // 14
const col2 = 90;
const col3 = 150;

/* ===== ROW 1 ===== */

doc.text(`Payable Net Amount : ${inv.amount_paid}`, col1, y);
doc.text(`Pending Amount : ${inv.pending_amount}`, col2, y);

/* DATE COLUMN */

if (Number(inv.pending_amount) > 0 && inv.committed_date) {
  doc.text(
    `Committed Date : ${formatDisplayDate(inv.committed_date)}`,
    col3,
    y
  );
} else if (Number(inv.pending_amount) === 0 && inv.clearing_date) {
  doc.text(
    `Clearing Date : ${formatDisplayDate(inv.clearing_date)}`,
    col3,
    y
  );
}

y += 6;

/* ===== ROW 2 : PAYMENT MODES (ALIGNED) ===== */

if (cash > 0) {
  doc.text(`Cash : ${cash}`, col1, y);
}

if (upi > 0) {
  doc.text(`UPI : ${upi}`, col2, y);
}

if (neft > 0) {
  doc.text(`NEFT : ${neft}`, col3, y);
}

/* NEXT LINE IF MORE MODES */
y += 5;

if (rtgs > 0) {
  doc.text(`RTGS : ${rtgs}`, col1, y);
}

if (cheque > 0) {
  doc.text(`Cheque : ${cheque}`, col2, y);
}

y += 4;



/* ================= PAYMENT HISTORY ================= */

doc.setFont("helvetica","bold");
doc.setFontSize(11);
const history = payments || [];

if (history.length) {

  doc.setFont("helvetica","bold");
  doc.setFontSize(11);
  doc.text("Payment History", left, y);

  y += 4;
  doc.line(left, y, right, y);
  y += 4;

  doc.setFont("helvetica","normal");

  autoTable(doc,{
    startY:y,

    head:[["#", "Date", "Mode", "Amount", "Remark"]],

    body: history.map((p,i)=>[
      i+1,
      formatDisplayDate(p.payment_date),
      p.payment_mode,
      p.amount,
      p.remarks || "-"
    ]),

    styles:{ fontSize:9, cellPadding:3, halign:"center" },
    headStyles:{ fillColor:[0,0,0], textColor:255 },

    columnStyles:{
      0:{cellWidth:10},
      1:{cellWidth:35},
      2:{cellWidth:35},
      3:{cellWidth:30},
      4:{cellWidth:60}
    }
  });

  y = doc.lastAutoTable.finalY + 3;
}


/* FOOTER */

y += 3;
doc.line(left, y, right, y);

y += 6;

doc.setFontSize(10);
doc.setFont("helvetica","normal");
doc.text("Thank you for your business!", left, y);

y += 4;

doc.setFont("helvetica","italic");
doc.text("Visit Again!", left, y);

return doc;
};


/* =====================================================
   DOWNLOAD PDF
===================================================== */
const downloadPDF = () => {

  const doc = generatePDF();

  const safeCustomer = inv.customer_name
    .trim()
    .replace(/\s+/g,"_")
    .replace(/[^a-zA-Z0-9_]/g,"");

  const safeInvoice = String(inv.invoice_no)
    .replace(/\s+/g,"")
    .replace(/[^a-zA-Z0-9]/g,"");

  doc.save(`${safeCustomer}_${safeInvoice}.pdf`);
};


/* =====================================================
   PRINT PDF (SAME STRUCTURE)
===================================================== */
const printInvoice = () => {

  const doc = generatePDF();

  const blob = doc.output("blob");
  const url = URL.createObjectURL(blob);

  const win = window.open(url);

  win.onload = () => {
    win.focus();
    win.print();
  };
};

  /* ================= UI ================= */
  return (
    <div className="vi-page">
      <button
className="tc-btn tc-back"
onClick={()=>navigate(-1)}
>
← Back
</button>
    
    <div id="invoice-pdf" className="pdfinv-wrapper">
    
    {/* ================= HEADER ================= */}
<div className="vi-header">
  

{/* LEFT */}
<div className="vi-brand">
  <h1 className="vi-title">Shriwas Traders</h1>

  <p className="vi-address">
    GRXW+RG9, Bidkar Ward, Sindhi Colony,<br/>
    Hinganghat,Maharashtra – 442301 <br/>
    Mobile No: +91 9881737001, +91 9881737003
  </p>
</div>

{/* CENTER */}
<div className="vi-center">
  DELIVERY CHALLAN
</div>

{/* RIGHT */}
<div className="vi-meta">
  <p>
    <strong>Invoice No:</strong> {inv.invoice_no}<br/>
    <strong>Date:</strong> {formatDisplayDate(inv.invoice_date)}
  </p>
</div>

</div>

<div className="vi-line"></div>
    
    
    
    {/* ================= CUSTOMER ================= */}
<h3 className="vi-section">Customer Details</h3>

<div className="vi-customer">

{/* ONE ROW */}
<div>Name: {inv.customer_name}</div>
<div>Mobile: {inv.customer_mobile}</div>
<div>Vehicle: {inv.vehicle_no || "-"}</div>

{/* ADDRESS FULL ROW */}
<div className="full">
Place Of Supply: {inv.customer_address || "-"}
</div>

</div>
    
    
    
    {/* ================= ITEMS TABLE ================= */}
    {/* ================= ITEMS TABLE ================= */}

<table className="vi-table">

<thead>
<tr>
<th>#</th>
<th className="left">Item</th>
<th>Qty</th>
<th>Unit</th>
<th>Rate</th>
<th>Amount</th>
</tr>
</thead>

<tbody>

{items.map((item,i)=>(

<tr key={i}>

<td>{i+1}</td>

<td className="left">
{item.product_name} {item.size || ""}
</td>

<td>{item.quantity}</td>
<td>{item.uom || "-"}</td>

<td>{item.rate}</td>

<td>{item.total_amount}</td>

</tr>

))}

</tbody>

</table>
    
    
    
    {/* ================= TOTAL ================= */}
    <div className="vi-total">
    
    <div>
    Amount in Words: {amountWords(inv.net_amount)}
    </div>
    
    <div className="vi-grand">
    Total: Rs. {inv.net_amount}
    </div>
    
    </div>
    
    <div className="vi-line"></div>
    
    
    
    {/* ================= OTHER CHARGES ================= */}
    <h3 className="vi-section">Other Charges</h3>
    
    <div className="vi-bill">
    <div><span>Loading Charges</span> {inv.loading_charges}</div>
    <div><span>Unloading Charges</span> {inv.unloading_charges}</div>
    <div><span>Freight Charges</span> {inv.other_expenses}</div>
    </div>
    
    
    
    
   {/* ================= BILLING SUMMARY ================= */}
<h3 className="vi-section mt-3">Billing Summary</h3>

<div className="vi-bill">

<div>
<span>Instance Discount</span> {inv.discount_amount}
</div>

<div>
<span>Paid Amount</span> {inv.amount_paid}
</div>

<div>
<span>Pending Amount</span> {inv.pending_amount}
</div>

{/* PAYMENT MODE AMOUNTS */}

{cash > 0 && (
<div>
<span>Cash</span> ₹ {cash}
</div>
)}

{upi > 0 && (
<div>
<span>UPI</span> ₹ {upi}
</div>
)}

{neft > 0 && (
<div>
<span>NEFT</span> ₹ {neft}
</div>
)}

{rtgs > 0 && (
<div>
<span>RTGS</span> ₹ {rtgs}
</div>
)}

{cheque > 0 && (
<div>
<span>Cheque</span> ₹ {cheque}
</div>
)}

{/* COMMITTED DATE */}

{Number(inv.pending_amount) > 0 && inv.committed_date && (
<div>
<span>Committed Date</span> {formatDisplayDate(inv.committed_date)}
</div>
)}

{/* CLEARING DATE */}

{Number(inv.pending_amount) === 0 && inv.clearing_date && (
<div>
<span>Clearing Date</span> {formatDisplayDate(inv.clearing_date)}
</div>
)}

</div>
    

{/* ================= PAYMENT HISTORY ================= */}
{allPayments.length > 0 && (

<>
  <h3 className="vi-section mt-3">Payment History</h3>

  <div className="payment-table">

    <div className="pay-head">
      <span>#</span>
      <span>Date</span>
      <span>Amount</span>
      <span>Mode</span>
      <span>Remark</span>
    </div>

    {allPayments.map((p,i)=>(

      <div className="pay-row-table" key={p.payment_id || i}>
        <span>{i+1}</span>
        <span>{formatDisplayDate(p.payment_date)}</span>
        <span className="amt">₹ {p.amount}</span>
        <span>{p.payment_mode || p.mode || "-"}</span>
        <span>{p.remarks || "-"}</span>
      </div>

    ))}

  </div>
</>

)}

{/* ================= ADD PAYMENT ================= */}
{/* ================= ADD PAYMENT ================= */}
<h3 className="vi-section mt-3">Add Payment</h3>

<div className="vi-payment-box">

{/* AMOUNT */}
<input
  type="text"
  inputMode="numeric"
  placeholder="Enter amount"
  value={payAmount}
  onChange={(e)=>{
    const value = e.target.value.replace(/\D/g,"");
    setPayAmount(value);
  }}
/>

{/* PAYMENT MODE */}
<select
value={payMode}
onChange={e => setPayMode(e.target.value)}
>
<option value="CASH">Cash</option>
<option value="UPI">UPI</option>
<option value="NEFT">NEFT</option>
<option value="RTGS">RTGS</option>
<option value="CHEQUE">Cheque</option>
</select>

{/* PAYMENT REMARK */}
<input
type="text"
placeholder="Payment Remark (optional)"
value={payRemark}
onChange={e => setPayRemark(e.target.value)}
/>

{/* BUTTON */}
<button onClick={addPayment} disabled={payLoading}>
{payLoading ? "Saving..." : "Add Payment"}
</button>

</div>
</div>

    
    
    {/* ================= PDF BUTTON ================= */}
    <div className="invpdf-buttons no-print">

<button
className="invpdf-download"
onClick={downloadPDF}
>
Download PDF
</button>

<button
className="invpdf-print"
onClick={printInvoice}
>
Print
</button>



</div>
    
    </div>
    );


  
}
