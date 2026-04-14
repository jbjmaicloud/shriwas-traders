import { useParams } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import { generatePaymentPDF } from "../utils/paymentPdf";
import "./ViewPayment.css";
import { useNavigate } from "react-router-dom";

export default function ViewPayment(){
    const navigate = useNavigate();

const { paymentNo } = useParams();

const [payment,setPayment] = useState(null);
const [loading,setLoading] = useState(true);
const [error,setError] = useState("");

/* ================= FETCH PAYMENT ================= */

useEffect(()=>{

const fetchPayment = async()=>{

try{

const res = await fetch(`https://api.mahayashada.org/shrivas/api/payment-out/${paymentNo}`);
const data = await res.json();

if(data.success){
setPayment(data.payment);
}else{
setError("Payment not found");
}

}catch(err){
setError("Server error. Please try again.");
}

setLoading(false);

};

fetchPayment();

},[paymentNo]);

/* ================= DATE FORMAT ================= */

const formatDate = (date)=>{
return new Date(date).toLocaleDateString("en-GB");
};

/* ================= DOWNLOAD ================= */

const download = useCallback(()=>{

if(!payment) return;

const pdf = generatePaymentPDF(payment);
pdf.save(`${payment.party_name}_${payment.payment_no}.pdf`);

},[payment]);

/* ================= PRINT ================= */

const print = useCallback(()=>{

if(!payment) return;

const pdf = generatePaymentPDF(payment);

const blob = pdf.output("blob");
const url = URL.createObjectURL(blob);

const win = window.open(url);

win.onload = ()=>{
win.focus();
win.print();
};

},[payment]);

/* ================= STATES ================= */

if(loading)
return <div className="pv-loading">Loading Payment...</div>;

if(error)
return <div className="pv-error">{error}</div>;

return(

<div className="pv-page">
<button
className="tnc-btn tnc-back"
onClick={()=>navigate(-1)}
>
← Back
</button>

<h2 className="pv-title"> View Payment</h2>

<div className="pv-card">

<div className="pv-row">
<span>Payment No</span>
<strong>{payment.payment_no}</strong>
</div>

<div className="pv-row">
<span>Date</span>
<strong>{formatDate(payment.payment_date)}</strong>
</div>

<div className="pv-row">
<span>Mode Of Payment</span>
<strong>{payment.account_type}</strong>
</div>

<div className="pv-row">
<span>Reference</span>
<strong>{payment.reference_name || "-"}</strong>
</div>

<div className="pv-row">
<span>Party Name</span>
<strong className="pv-party">{payment.party_name}</strong>
</div>

<div className="pv-row">
  <span>Mobile No</span>
  <strong>{payment.mobile_no || "-"}</strong>
</div>

<div className="pv-row">
<span>Amount</span>
<strong className="pv-amount">
₹ {Number(payment.amount).toLocaleString("en-IN")}
</strong>
</div>

</div>

<div className="pv-buttons">

<button className="pv-download" onClick={download}>
Download PDF
</button>

<button className="pv-print" onClick={print}>
Print
</button>

</div>

</div>

);
}