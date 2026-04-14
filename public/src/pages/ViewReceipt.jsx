import { useParams } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import { generateReceiptPDF } from "../utils/receiptPdf";
import "./ViewReceipt.css";
import { useNavigate } from "react-router-dom";

export default function ViewReceipt(){

  const navigate = useNavigate();

  const { receiptNo } = useParams();

  const [receipt,setReceipt] = useState(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");

  /* ================= FETCH RECEIPT ================= */

  useEffect(()=>{

    const fetchReceipt = async ()=>{

      try{

        const res = await fetch(
          `https://api.mahayashada.org/shrivas/api/payment-in/${receiptNo}`
        );

        if(!res.ok) throw new Error("Server error");

        const data = await res.json();

        if(data.success){
          setReceipt(data.receipt);
        }else{
          setError("Receipt not found");
        }

      }catch(err){
        setError("Unable to load receipt");
      }

      setLoading(false);

    };

    fetchReceipt();

  },[receiptNo]);

  /* ================= DATE FORMAT ================= */

  const formatDate = (date)=>{
    return new Date(date).toLocaleDateString("en-GB");
  };

  /* ================= DOWNLOAD ================= */

  const download = useCallback(()=>{

    if(!receipt) return;

    const pdf = generateReceiptPDF(receipt);

    pdf.save(`${receipt.party_name}_${receipt.receipt_no}.pdf`);

  },[receipt]);

  /* ================= PRINT ================= */

  const print = useCallback(()=>{

    if(!receipt) return;

    const pdf = generateReceiptPDF(receipt);

    const blob = pdf.output("blob");

    const url = URL.createObjectURL(blob);

    const win = window.open(url);

    win.onload = ()=>{
      win.focus();
      win.print();
    };

  },[receipt]);

  /* ================= UI STATES ================= */

  if(loading){
    return <div className="rv-loading">Loading Receipt...</div>;
  }

  if(error){
    return <div className="rv-error">{error}</div>;
  }

  /* ================= UI ================= */

  return(

    <div className="rv-page">

      <button
        className="tnc-btn tnc-back"
        onClick={()=>navigate(-1)}
      >
        ← Back
      </button>

      <h2 className="rv-title"> View Receipt</h2>

      <div className="rv-card">

        <div className="rv-row">
          <span>Receipt No</span>
          <strong>{receipt.receipt_no}</strong>
        </div>

        <div className="rv-row">
          <span>Date</span>
          <strong>{formatDate(receipt.receipt_date)}</strong>
        </div>

        <div className="rv-row">
          <span>Mode Of Payment</span>
          <strong>{receipt.account_type}</strong>
        </div>

        {/* ✅ ADD MOBILE NUMBER HERE */}
        <div className="rv-row">
          <span>Mobile No</span>
          <strong>{receipt.mobile_no || "-"}</strong>
        </div>

        <div className="rv-row">
          <span>Party Name</span>
          <strong className="rv-party">{receipt.party_name}</strong>
        </div>

        <div className="rv-row">
          <span>Amount</span>
          <strong className="rv-amount">
            ₹ {Number(receipt.amount).toLocaleString("en-IN")}
          </strong>
        </div>

        {receipt.reference_name && (
          <div className="rv-row">
            <span>Reference</span>
            <strong>{receipt.reference_name}</strong>
          </div>
        )}

        {receipt.remarks && (
          <div className="rv-row">
            <span>Remarks</span>
            <strong>{receipt.remarks}</strong>
          </div>
        )}

      </div>

      <div className="rv-buttons">

        <button className="rv-download" onClick={download}>
          Download PDF
        </button>

        <button className="rv-print" onClick={print}>
          Print
        </button>

      </div>

    </div>

  );
}