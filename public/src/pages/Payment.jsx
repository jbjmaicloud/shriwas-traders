import { useState } from "react";
import Swal from "sweetalert2";
import { generatePaymentPDF } from "../utils/paymentPdf";
import "./Payment.css";
import { useNavigate } from "react-router-dom";

export default function Payment(){

  const navigate = useNavigate();

  const today = new Date().toISOString().split("T")[0];

  const [form,setForm] = useState({
    payment_date:today,
    account_type:"CASH",
    reference_name:"",
    party_name:"",
    mobile_no:"",
    amount:"",
    remarks:""
  });

  const [loading,setLoading] = useState(false);

  const normalizeMobile = (mobile) => {
    if (!mobile) return "";
  
    let clean = mobile.replace(/\D/g, "");
  
    if (clean.startsWith("91") && clean.length >= 12) {
      clean = clean.slice(2);
    }
  
    if (clean.startsWith("0") && clean.length >= 11) {
      clean = clean.slice(1);
    }
  
    return clean.slice(0, 10);
  };
  
  const isValidMobile = (mobile) => {
    const clean = normalizeMobile(mobile);
    return /^[6-9]\d{9}$/.test(clean);
  };

  /* ================= CHANGE HANDLER ================= */
  const change = (field, value) => {

    let updatedValue = value;
  
    /* ================= AMOUNT ================= */
    if (field === "amount") {
      // allow decimal up to 2 digits
      if (!/^\d*\.?\d{0,2}$/.test(value)) return;
    }
  
    /* ================= MOBILE ================= */
    if (field === "mobile_no") {

      // allow only numbers and +
      updatedValue = value.replace(/[^0-9+]/g, "");
    
      let clean = updatedValue.replace(/\D/g, "");
    
      // allow typing 12 digit
      if (clean.startsWith("91")) {
        clean = clean.slice(0, 12);
      } else if (clean.startsWith("0")) {
        clean = clean.slice(0, 11);
      } else {
        clean = clean.slice(0, 10);
      }
    
      // DO NOT BLOCK typing (important)
      updatedValue = updatedValue;
    }
  
    /* ================= PARTY NAME ================= */
    if (field === "party_name") {
  
      // allow letters + space + dot + &
      updatedValue = value
        .replace(/[^A-Za-z\s.&]/g, "")
        .replace(/\s{2,}/g, " "); // remove extra spaces
  
      // capitalize each word
      updatedValue = updatedValue.replace(/\b\w/g, c => c.toUpperCase());
    }
  
    /* ================= SET STATE ================= */
    setForm(prev => ({
      ...prev,
      [field]: updatedValue
    }));
  };

  /* ================= VALIDATION ================= */
  const validate = () => {

    const cleanMobile = form.mobile_no.replace(/^(\+91|0)/, "");
  
    /* PARTY NAME */
    if (!/^[A-Za-z\s]{2,50}$/.test(form.party_name.trim())) {
      Swal.fire("Enter valid party name");
      return false;
    }
  
    /* MOBILE (FINAL STRICT VALIDATION) */
  if (!isValidMobile(cleanMobile)) {
    Swal.fire({
      icon: "error",
      title: "Invalid Mobile",
      text: "Enter valid mobile (10 digit, starts from 6-9)"
    });
    return false;
  }

  
    /* AMOUNT */
    if (!form.amount || Number(form.amount) <= 0) {
      Swal.fire("Enter valid amount");
      return false;
    }
  
    /* DATE */
    const selectedDate = new Date(form.payment_date);
    const todayDate = new Date();
    const year = selectedDate.getFullYear();
  
    if (year < 2020 || year > todayDate.getFullYear()) {
      Swal.fire("Invalid date selected");
      return false;
    }
  
    return true;
  };

   

  /* ================= SAVE ================= */
  const savePayment = async (mode)=>{

    if(!validate()) return;

    const confirm = await Swal.fire({
      title:"Confirm Payment",
      text:"Are you sure you want to save this payment entry?",
      icon:"question",
      showCancelButton:true,
      confirmButtonText:"Yes Save"
    });

    if(!confirm.isConfirmed) return;

    setLoading(true);

    try{

      const cleanMobile = normalizeMobile(form.mobile_no);

      const res = await fetch(
        "https://api.mahayashada.org/shrivas/api/payment-out",
        {
          method:"POST",
          headers:{ "Content-Type":"application/json" },
          body: JSON.stringify({
            ...form,
            mobile_no: cleanMobile   // ✅ FINAL FIX
          })
        }
      );

      const data = await res.json();

      if(!data.success){
        Swal.fire("Save failed");
        setLoading(false);
        return;
      }

      const paymentData = {
        ...form,
        mobile_no: cleanMobile,   // ✅ use clean mobile in PDF also
        payment_no:data.paymentNo
      };

      /* ================= PDF ================= */
      const pdf = generatePaymentPDF(paymentData);

      const safeName = form.party_name.replace(/\s+/g,"_");
      const fileName = `${safeName}_${data.paymentNo}.pdf`;

      if(mode==="print"){
        const blob = pdf.output("blob");
        const url = URL.createObjectURL(blob);

        const win = window.open(url);
        win.onload = ()=>{
          win.focus();
          win.print();
        };
      }else{
        pdf.save(fileName);
      }

      Swal.fire({
        icon:"success",
        title:"Payment Saved",
        text:`Payment No : ${data.paymentNo}`
      });

      /* ================= RESET ================= */
      setForm({
        payment_date:today,
        account_type:"CASH",
        reference_name:"",
        party_name:"",
        mobile_no:"",   // ✅ IMPORTANT FIX
        amount:"",
        remarks:""
      });

    }catch(err){
      console.log(err);
      Swal.fire("Server error");
    }

    setLoading(false);
  };

  /* ================= UI ================= */
  return(

    <div className="payment-page">

      <button
        className="tnc-btn tnc-back"
        onClick={()=>navigate(-1)}
      >
        ← Back
      </button>

      <h2 className="payment-title">Create Payment</h2>

      <div className="payment-card">

        {/* DATE + MODE */}
        <div className="payment-row">

          <div className="field">
            <label>Date</label>
            <input
              type="date"
              value={form.payment_date}
              onChange={e=>change("payment_date",e.target.value)}
            />
          </div>

          <div className="field">
            <label>Mode of Payment</label>
            <select
              value={form.account_type}
              onChange={e=>change("account_type",e.target.value)}
            >
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="RTGS">RTGS</option>
              <option value="NEFT">NEFT</option>
              <option value="CHEQUE">Cheque</option>
            </select>
          </div>

        </div>

        {/* PARTY + MOBILE */}
        <div className="payment-row">

          <div className="field">
            <label>Name of Party</label>
            <input
              type="text"
              value={form.party_name}
              onChange={e=>change("party_name",e.target.value)}
            />
          </div>

          <div className="field">
            <label>Mobile No</label>
            <input
              type="text"
              value={form.mobile_no}
              onChange={e=>change("mobile_no",e.target.value)}
            />
          </div>

        </div>

        {/* AMOUNT + REFERENCE */}
        <div className="payment-row">

          <div className="field">
            <label>Amount</label>
            <input
              type="text"
              value={form.amount}
              onChange={e=>change("amount",e.target.value)}
            />
          </div>

          <div className="field">
            <label>Reference (optional)</label>
            <input
              type="text"
              value={form.reference_name}
              onChange={e=>change("reference_name",e.target.value)}
            />
          </div>

        </div>

        {/* REMARKS */}
       

        {/* TOTAL */}
        <div className="payment-total">
        Total : ₹ {Number(form.amount || 0).toLocaleString("en-IN")}
        </div>

        {/* BUTTONS */}
        <div className="payment-actions">

          <button
            className="save-btn"
            onClick={()=>savePayment("download")}
            disabled={loading}
          >
            {loading ? "Saving..." : "Save & Download"}
          </button>

          <button
            className="print-btn"
            onClick={()=>savePayment("print")}
            disabled={loading}
          >
            {loading ? "Saving..." : "Save & Print"}
          </button>

        </div>

      </div>

    </div>
  );
}