import { useState, useCallback, useEffect } from "react";
import Swal from "sweetalert2";
import { generateReceiptPDF } from "../utils/receiptPdf";
import "./Payment.css";
import { useNavigate } from "react-router-dom";

export default function CreateReceipt() {

  const navigate = useNavigate();

  const today = new Date().toISOString().split("T")[0];

  const initialForm = {
    receipt_date: today,
    account_type: "CASH",
    reference_name: "",
    party_name: "",
    mobile_no: "",
    amount: "",
    remarks: ""
  };

  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState(0);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggest, setShowSuggest] = useState(false);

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

  /* ================= INPUT CHANGE ================= */

  const change = (field, value) => {

    if (field === "amount") {
      value = value.replace(/[^\d]/g, "");
    }

    if (field === "mobile_no") {

      // allow only digits + +
      value = value.replace(/[^0-9+]/g, "");
    
      let clean = value.replace(/\D/g, "");
    
      // handle formats
      if (clean.startsWith("91")) {
        clean = clean.slice(0, 12);
      } 
      else if (clean.startsWith("0")) {
        clean = clean.slice(0, 11);
      } 
      else {
        clean = clean.slice(0, 10);
      }
    
      // ✅ APPLY BACK TO INPUT (THIS WAS MISSING)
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

    if (field === "party_name") {
      value = value.replace(/[^A-Za-z\s]/g, "");
    }

    setForm(prev => ({ ...prev, [field]: value }));
  };

  /* ================= CUSTOMER SEARCH ================= */

  const searchCustomer = async (text) => {

    if (text.length < 3) {
      setSuggestions([]);
      setShowSuggest(false);
      return;
    }

    try {
      const res = await fetch(
        `https://api.mahayashada.org/shrivas/api/customers/search?term=${text}`
      );

      const data = await res.json();

      if (data.success) {
        setSuggestions(data.customers || []);
        setShowSuggest(true);
      }

    } catch (err) {
      console.log(err);
    }
  };

  /* ================= FETCH PENDING ================= */

  useEffect(() => {

    const fetchPending = async () => {
      const cleanMobile = normalizeMobile(form.mobile_no);
      if (cleanMobile.length !== 10) return;

      try {

        const res = await fetch(
          `https://api.mahayashada.org/shrivas/api/invoice/pending/${form.mobile_no}`
        );

        const data = await res.json();

        if (data.success) {
          const total = data.rows.reduce(
            (sum, r) => sum + Number(r.pending_amount || 0),
            0
          );
          setPending(total);
        }

      } catch (err) {
        console.log(err);
      }
    };

    fetchPending();

  }, [form.mobile_no]);

  /* ================= VALIDATION ================= */

  const validate = () => {

    if (!form.party_name.trim()) {
      Swal.fire("Validation", "Enter party name", "warning");
      return false;
    }

    if (!/^[A-Za-z\s]+$/.test(form.party_name)) {
      Swal.fire("Validation", "Only letters allowed", "warning");
      return false;
    }

    const cleanMobile = normalizeMobile(form.mobile_no);

    if (!isValidMobile(cleanMobile)) {
      Swal.fire("Validation", "Enter valid mobile (starts 6-9)", "warning");
      return false;
    }

    if (!form.amount || Number(form.amount) <= 0) {
      Swal.fire("Validation", "Enter valid amount", "warning");
      return false;
    }

    /* ✅ OVERPAYMENT CHECK */
    if (Number(form.amount) > pending) {
      Swal.fire(
        "Error",
        `Amount cannot exceed pending ₹${pending}`,
        "error"
      );
      return false;
    }

    return true;
  };

  /* ================= SAVE RECEIPT ================= */

  const saveReceipt = useCallback(async (mode) => {

    if (loading) return;
  
    if (!validate()) return;
  
    const confirm = await Swal.fire({
      title: "Confirm Receipt",
      html: `
        <b>Customer:</b> ${form.party_name}<br/>
        <b>Amount:</b> ₹ ${Number(form.amount).toLocaleString("en-IN")}
      `,
      icon: "question",
      showCancelButton: true
    });
  
    if (!confirm.isConfirmed) return;
  
    setLoading(true);
  
    try {
  
      /* ================= NORMALIZE MOBILE ================= */
      const cleanMobile = normalizeMobile(form.mobile_no);
  
      /* ================= API ================= */
      const res = await fetch(
        "https://api.mahayashada.org/shrivas/api/payment-in/create",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            mobile_no: cleanMobile   // ✅ IMPORTANT FIX
          })
        }
      );
  

      const data = await res.json();

      if (!data.success) {
        Swal.fire("Error", data.message || "Save failed", "error");
        setLoading(false);
        return;
      }

      /* ================= PDF ================= */

      const pdf = generateReceiptPDF({
        ...form,
        mobile_no: cleanMobile,
        receipt_no: data.receiptNo
      });
      const safeName = form.party_name.replace(/\s+/g, "_");

      if (mode === "print") {

        const blob = pdf.output("blob");
        const url = URL.createObjectURL(blob);

        const win = window.open(url);
        win.onload = () => win.print();

      } else {
        pdf.save(`${safeName}_${data.receiptNo}.pdf`);
      }

      Swal.fire("Success", `Receipt No: ${data.receiptNo}`, "success");

      setForm(initialForm);
      setPending(0);

    } catch (err) {
      Swal.fire("Error", "Server error occurred", "error");
    }

    setLoading(false);

  }, [form, pending]);

  /* ================= UI ================= */

  return (

    <div className="payment-page">

      <button className="tnc-btn tnc-back" onClick={() => navigate(-1)}>
        ← Back
      </button>

      <h2 className="payment-title">Create Receipt</h2>

      <div className="payment-card">

        {/* DATE + MODE */}
        <div className="payment-row">

          <div className="field">
            <label>Date</label>
            <input
              type="date"
              value={form.receipt_date}
              onChange={e => change("receipt_date", e.target.value)}
            />
          </div>

          <div className="field">
            <label>Payment Mode</label>
            <select
              value={form.account_type}
              onChange={e => change("account_type", e.target.value)}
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
            <label>Party Name</label>
            <input
              type="text"
              value={form.party_name}
              onChange={e => change("party_name", e.target.value)}
            />
          </div>

          <div className="field" style={{ position: "relative" }}>
            <label>Mobile</label>

            <input
              type="text"
              value={form.mobile_no}
              onChange={e => {
                const val = e.target.value;
                change("mobile_no", val);
                searchCustomer(val);
              }}
              onFocus={() => suggestions.length && setShowSuggest(true)}
              onBlur={() => setTimeout(() => setShowSuggest(false), 200)}
            />

            {/* AUTOCOMPLETE */}
            {showSuggest && suggestions.length > 0 && (
              <div className="cust-dropdown">
                {suggestions.map((c, i) => (
                  <div
                    key={i}
                    className="cust-item"
                    onClick={() => {
                      setForm(prev => ({
                        ...prev,
                        party_name: c.customer_name,
                        mobile_no: c.mobile_no
                      }));
                      setShowSuggest(false);
                    }}
                  >
                    <b>{c.customer_name}</b>
                    <span>{c.mobile_no}</span>
                  </div>
                ))}
              </div>
            )}

          </div>

        </div>

        {/* PENDING */}
        {pending > 0 && (
          <div className="pending-box">
            Pending: ₹ {pending.toLocaleString("en-IN")}
          </div>
        )}

        {/* AMOUNT */}
        <div className="payment-row">

          <div className="field">
            <label>Amount</label>
            <input
              type="text"
              value={form.amount}
              onChange={e => change("amount", e.target.value)}
            />
          </div>

          <div className="field">
            <label>Reference</label>
            <input
              type="text"
              value={form.reference_name}
              onChange={e => change("reference_name", e.target.value)}
            />
          </div>

        </div>

        {/* TOTAL */}
        <div className="payment-total">
          ₹ {Number(form.amount || 0).toLocaleString("en-IN")}
        </div>

        {/* BUTTONS */}
        <div className="payment-actions">

          <button
            className="save-btn"
            onClick={() => saveReceipt("download")}
            disabled={loading}
          >
            {loading ? "Saving..." : "Save & Download"}
          </button>

          <button
            className="print-btn"
            onClick={() => saveReceipt("print")}
            disabled={loading}
          >
            {loading ? "Saving..." : "Save & Print"}
          </button>

        </div>

      </div>

    </div>
  );
}