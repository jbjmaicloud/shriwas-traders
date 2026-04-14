import { useState, useEffect } from "react";
import Swal from "sweetalert2";
import "./PendingInvoice.css";

export default function PendingInvoice() {

  const today = new Date().toISOString().split("T")[0];

  const [invoiceDate, setInvoiceDate] = useState(today);
  const [committedDate, setCommittedDate] = useState(today);
  const [suggestions, setSuggestions] = useState([]);
const [showSuggestions, setShowSuggestions] = useState(false);

  const [customer, setCustomer] = useState({
    customer_name: "",
    mobile_no: "",
   
  });

  const [pendingAmount, setPendingAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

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

  /* ================= FIELD VALIDATION ================= */


  useEffect(() => {

    if (!customer.customer_name && !customer.mobile_no) {
      setSuggestions([]);
      return;
    }
  
    const timer = setTimeout(async () => {
  
      try {
  
        const term = customer.customer_name || normalizeMobile(customer.mobile_no);
  
        const res = await fetch(
          `https://api.mahayashada.org/shrivas/api/customers/search?term=${encodeURIComponent(term)}`
        );
  
        const data = await res.json();
  
        if (data.success) {
          setSuggestions(data.customers);
          setShowSuggestions(true);
        }
  
      } catch (err) {
        console.error(err);
      }
  
    }, 300);
  
    return () => clearTimeout(timer);
  
  }, [customer.customer_name, customer.mobile_no]);


  const selectCustomer = (c) => {

    setCustomer({
      customer_name: c.customer_name,
      mobile_no: c.mobile_no,
    
    });
  
    setSuggestions([]);
    setShowSuggestions(false);
  };



  const validateField = (name, value) => {

    let error = "";

    if (name === "customer_name") {
      if (!value.trim())
        error = "Customer name required";
      else if (!/^[A-Za-z\s]+$/.test(value))
        error = "Only letters allowed";
      else if (value.length < 3)
        error = "Minimum 3 characters";
    }

    if (name === "mobile_no") {

      if (!value.trim()) error = "Mobile required";

      const clean = value.replace(/^(\+91|91|0)/, "");

      if (clean.length !== 10)
        error = "Enter valid mobile number";
    }

    setErrors(prev => ({ ...prev, [name]: error }));
  };

  /* ================= HANDLE CHANGE ================= */
  const handleChange = (field, value) => {
    if (field === "mobile_no") {

      value = value.replace(/[^0-9+]/g, "");
    
      let clean = value.replace(/\D/g, "");
    
      if (clean.startsWith("91")) {
        clean = clean.slice(0, 12);
      } 
      else if (clean.startsWith("0")) {
        clean = clean.slice(0, 11);
      } 
      else {
        clean = clean.slice(0, 10);
      }
    
      // ✅ APPLY BACK (IMPORTANT)
      if (value.startsWith("+91")) {
        value = "+91" + clean.slice(2);
      } 
      else if (value.startsWith("91")) {
        value = clean;
      }
      else if (value.startsWith("0")) {
        value = "0" + clean.slice(1);
      } 
      else {
        value = clean;
      }
    }

    if (field === "customer_name") {
      value = value.replace(/[^A-Za-z\s]/g, "");
    }

    setCustomer(prev => ({
      ...prev,
      [field]: value
    }));

    validateField(field, value);
  };

  /* ================= VALIDATE ================= */
  const validate = () => {

    const cleanMobile = normalizeMobile(customer.mobile_no);
  
    if (!customer.customer_name.trim()) {
      return Swal.fire("Error", "Customer name required", "error");
    }
  
    if (!isValidMobile(cleanMobile)) {
      return Swal.fire("Error", "Invalid mobile (starts 6-9)", "error");
    }
  
    if (!pendingAmount || Number(pendingAmount) <= 0) {
      return Swal.fire("Error", "Enter valid pending amount", "error");
    }
  
    if (!committedDate) {
      return Swal.fire("Error", "Select committed date", "error");
    }
  
    if (Object.values(errors).some(e => e)) {
      return Swal.fire("Error", "Fix validation errors", "error");
    }
  
    return true;
  };

  /* ================= GENERATE INVOICE NO ================= */
  const generateInvoiceNo = () => {
    const now = new Date();
    const pad = n => n.toString().padStart(2, "0");

    return (
      pad(now.getFullYear() % 100) +
      pad(now.getMonth() + 1) +
      pad(now.getDate()) +
      pad(now.getHours()) +
      pad(now.getMinutes()) +
      pad(now.getSeconds())
    );
  };

  /* ================= SUBMIT ================= */
  const handleSubmit = async () => {

    if (!validate()) return;

    const invoiceNo = generateInvoiceNo();

    setLoading(true);

    try {
      const cleanMobile = normalizeMobile(customer.mobile_no);
      const res = await fetch(
        "https://api.mahayashada.org/shrivas/api/invoice/pending-entry",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            invoiceNo,
            invoiceDate,
            committedDate,
            pendingAmount: Number(pendingAmount),
            customer: {
              ...customer,
              mobile_no: cleanMobile   // ✅ CLEAN SAVE
            }
          })
        }
      );

      const data = await res.json();

      if (data.success) {

        Swal.fire({
          icon: "success",
          title: "Saved Successfully",
          text: `Invoice No: ${data.invoice_no}`
        });

        setCustomer({
          customer_name: "",
          mobile_no: "",
          vehicle_no: "",
          address: ""
        });

        setPendingAmount("");

      } else {
        Swal.fire("Error", data.message || "Save failed", "error");
      }

    } catch (err) {
      console.error(err);
      Swal.fire("Error", "Server error", "error");
    }

    setLoading(false);
  };

  return (
    <section className="pending-page">

      <div className="pending-container">

        {/* HEADER */}
        <div className="pending-top">
          <h1 className="pending-title"> Add Pending Amount</h1>

          <div className="date-box">
            <label>Invoice Date</label>
            <input
              type="date"
              value={invoiceDate}
              onChange={e => setInvoiceDate(e.target.value)}
            />
          </div>
        </div>
        <br></br>

        {/* FORM */}
        <div className="pending-card">

{/* ROW 1 */}
<div className="grid-3">

  {/* ================= CUSTOMER NAME ================= */}
  <div className="field suggest-wrapper">
    <label>Customer Name</label>

    <input
      value={customer.customer_name}
      onChange={(e) => handleChange("customer_name", e.target.value)}
      onFocus={() => setShowSuggestions(true)}
      autoComplete="off"
    />

    <span className="error">{errors.customer_name}</span>

    {showSuggestions && suggestions.length > 0 && (
      <div className="suggestion-box">
        {suggestions.map((c, i) => (
          <div
            key={i}
            className="suggestion-item"
            onClick={() => selectCustomer(c)}
          >
            <div>
              <strong>{c.customer_name}</strong>
              <p>{c.mobile_no}</p>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>

  {/* ================= MOBILE ================= */}
  <div className="field suggest-wrapper">
    <label>Mobile Number</label>

    <input
      value={customer.mobile_no}
      onChange={(e) => handleChange("mobile_no", e.target.value)}
      onFocus={() => setShowSuggestions(true)}
      autoComplete="off"
    />

    <span className="error">{errors.mobile_no}</span>
  </div>

 
</div>




          {/* ROW 2 */}
          <div className="grid-2">

            <div className="field">
              <label>Pending Amount</label>
              <input
                type="text"
                value={pendingAmount}
                onChange={e => setPendingAmount(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Committed Date</label>
              <input
                type="date"
                min={today}
                value={committedDate}
                onChange={e => setCommittedDate(e.target.value)}
              />
            </div>

          </div>

          <button
            className="submit-btn"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? "Saving..." : "Save Pending Amount"}
          </button>

        </div>

      </div>

    </section>
  );
}