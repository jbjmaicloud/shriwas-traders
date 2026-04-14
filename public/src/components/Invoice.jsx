import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import html2pdf from "html2pdf.js";
import "./Invoice.css";

export default function Invoice({ cart: normalCart = [] }) {
  const location = useLocation();

  /* ================= CART SOURCE ================= */
  const cart = location.state?.quickCart || normalCart;

   /* ================= CUSTOMER ================= */
   const [customer, setCustomer] = useState({
    customer_name: "",
    mobile_no: "",
    address: ""
  });

  /* ================= AUTOCOMPLETE STATES ================= */
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  /* ================= FETCH CUSTOMERS ================= */
  const fetchCustomers = async (query) => {
    if (!query || query.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    try {
      const res = await fetch(
        `https://api.mahayashada.org/shrivas/api/customers/search?q=${query}`
      );
      const data = await res.json();

      setSuggestions(data);
      setShowSuggestions(true);
    } catch (err) {
      console.error("Customer search failed", err);
    }
  };

  /* ================= SELECT CUSTOMER ================= */
  const selectCustomer = (cust) => {
    setCustomer({
      customer_name: cust.customer_name,
      mobile_no: cust.mobile_no,
      address: cust.address || ""
    });

    setSuggestions([]);
    setShowSuggestions(false);
  };

  /* ================= INVOICE META ================= */
  const now = new Date();
  const pad = (n) => n.toString().padStart(2, "0");

  const invoiceNo =
    pad(now.getFullYear() % 100) +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) +
    pad(now.getHours()) +
    pad(now.getMinutes()) +
    pad(now.getSeconds());

  const invoiceDate = now.toLocaleDateString("en-GB");

  /* ================= COMMITTED DATE ================= */
  const defaultCommit = new Date();
  defaultCommit.setDate(defaultCommit.getDate() + 30);

  const formatDate = (d) => d.toISOString().split("T")[0];

  /* ================= PAYMENT ================= */
  const [discount, setDiscount] = useState(0);
  const [paid, setPaid] = useState(0);
  const [paymentMode, setPaymentMode] = useState("CASH");
  const [committedDate, setCommittedDate] = useState(
    formatDate(defaultCommit)
  );
  const [remarks, setRemarks] = useState("");

  /* ================= TOTAL ================= */
  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const netAmount = total - discount;
  const pending = netAmount - paid;

  /* ================= VALIDATION ================= */
  const validateInvoice = () => {
    if (!customer.customer_name.trim()) {
      alert("Customer name is required");
      return false;
    }

    if (!/^[0-9]{10}$/.test(customer.mobile_no)) {
      alert("Mobile number must be 10 digits");
      return false;
    }

    if (cart.length === 0) {
      alert("Cart is empty");
      return false;
    }

    if (discount < 0 || discount > total) {
      alert("Invalid discount");
      return false;
    }

    if (paid < 0 || paid > netAmount) {
      alert("Paid amount cannot exceed Net Amount");
      return false;
    }

    return true;
  };

  /* ================= SAVE & DOWNLOAD ================= */
  const saveInvoice = async () => {
    if (!validateInvoice()) return;
  
    const res = await fetch("https://api.mahayashada.org/shrivas/api/invoice/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invoiceNo,
        customer,
        cart,
        discountAmount: discount,
        amountPaid: paid,
        paymentMode,
        committedDate,
        remarks
      })
    });
  
    const data = await res.json();
  
    if (!data.success) {
      alert("Invoice save failed");
      return;
    }
  
    const element = document.getElementById("invoice-pdf");
  
    const safeName = customer.customer_name.trim().replace(/\s+/g, "_");
    const fileName = `${safeName}_${invoiceNo}.pdf`;
  
    // ✅ HIDE BUTTON BEFORE PDF
    const buttons = document.querySelectorAll(".no-print");
    buttons.forEach(btn => btn.style.display = "none");
  
    await html2pdf()
      .set({
        margin: [6, 6, 6, 6],
        filename: fileName,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
      })
      .from(element)
      .save();
  
    // ✅ SHOW BUTTON AGAIN AFTER DOWNLOAD
    buttons.forEach(btn => btn.style.display = "block");
  };
  

  /* ================= AMOUNT IN WORDS ================= */
  const amountInWords = (num) => {
    if (num === 0) return "Zero Rupees Only";
  
    const ones = [
      "", "One", "Two", "Three", "Four", "Five",
      "Six", "Seven", "Eight", "Nine", "Ten",
      "Eleven", "Twelve", "Thirteen", "Fourteen",
      "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"
    ];
  
    const tens = [
      "", "", "Twenty", "Thirty", "Forty",
      "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
    ];
  
    const convertBelowThousand = (n) => {
      let str = "";
  
      if (n >= 100) {
        str += ones[Math.floor(n / 100)] + " Hundred ";
        n = n % 100;
      }
  
      if (n >= 20) {
        str += tens[Math.floor(n / 10)] + " ";
        n = n % 10;
      }
  
      if (n > 0) {
        str += ones[n] + " ";
      }
  
      return str.trim();
    };
  
    let result = "";
    let number = Math.floor(num);
  
    const crore = Math.floor(number / 10000000);
    number %= 10000000;
  
    const lakh = Math.floor(number / 100000);
    number %= 100000;
  
    const thousand = Math.floor(number / 1000);
    number %= 1000;
  
    if (crore > 0) result += convertBelowThousand(crore) + " Crore ";
    if (lakh > 0) result += convertBelowThousand(lakh) + " Lakh ";
    if (thousand > 0) result += convertBelowThousand(thousand) + " Thousand ";
    if (number > 0) result += convertBelowThousand(number) + " ";
  
    return result.trim() + " Rupees Only";
  };
  

  return (
    <div className="invoice-page" id="invoice-pdf">

      {/* ================= HEADER ================= */}
      <div className="invoice-header">
        <div>
          <h1>Shriwas Traders</h1>
          <p>GRXW+RG9, Bidkar Ward, Sindhi Colony, Hinganghat, Maharashtra – 442301</p>
        </div>

        <div className="invoice-meta">
          <p><strong>Invoice No:</strong> INV-{invoiceNo}</p>
          <p><strong>Date:</strong> {invoiceDate}</p>
        </div>
      </div>

      {/* ================= CUSTOMER ================= */}
       {/* CUSTOMER */}
       <section className="invoice-section">
        <h3>Customer Details</h3>

        <div className="form-grid">
          <div className="autocomplete">
            <input
              placeholder="Customer Name *"
              value={customer.customer_name}
              onChange={(e) => {
                const val = e.target.value;
                setCustomer({ ...customer, customer_name: val });
                fetchCustomers(val);
              }}
            />

            {showSuggestions && suggestions.length > 0 && (
              <ul className="autocomplete-list">
                {suggestions.map((c, i) => (
                  <li key={i} onClick={() => selectCustomer(c)}>
                    <strong>{c.customer_name}</strong>
                    <span>{c.mobile_no}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <input
            placeholder="Mobile Number *"
            value={customer.mobile_no}
            maxLength={10}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "");
              setCustomer({ ...customer, mobile_no: val });
              fetchCustomers(val);
            }}
          />

          <textarea
            placeholder="Address"
            value={customer.address}
            onChange={(e) =>
              setCustomer({ ...customer, address: e.target.value })
            }
          />
        </div>
      </section>

      {/* ================= ITEMS ================= */}
      <table className="invoice-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Item</th>
            <th>Qty</th>
            <th>Rate</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {cart.map((item, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>{item.product_name}</td>
              <td>{item.qty}</td>
              <td>₹ {item.price}</td>
              <td>₹ {item.price * item.qty}</td>
            </tr>
          ))}
        </tbody>
      </table>

    {/* ================= TOTAL ================= */}
<div className="invoice-total-right">
  <h4>Total Amount: ₹ {total}</h4>

  <p className="amount-words">
    <strong>Total Amount in Word:</strong>{" "}
    {amountInWords(netAmount)}
  </p>
</div>


      {/* ================= SUMMARY ================= */}
      <section className="invoice-section">
        <h3>Billing Summary</h3>

        <div className="inv-summary-grid">
          <div>
            <label>Instance Discount</label>
            <input
              type="number"
              value={discount}
              onChange={(e) => setDiscount(Number(e.target.value) || 0)}
            />
          </div>

          <div>
            <label>Payable Net Amount</label>
            <input value={netAmount} readOnly />
          </div>

          <div>
            <label>Paid</label>
            <input
              type="number"
              value={paid}
              onChange={(e) => setPaid(Number(e.target.value) || 0)}
            />
          </div>

          <div>
            <label>Pending</label>
            <input value={pending} readOnly />
          </div>

          <div>
            <label>Committed Date</label>
            <input
              type="date"
              value={committedDate}
              onChange={(e) => setCommittedDate(e.target.value)}
            />
          </div>

          <div>
            <label>Payment Mode</label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
            >
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="CARD">Card</option>
            </select>
          </div>
        </div>
      </section>

      {/* ================= REMARKS ================= */}
      <section className="invoice-section">
        <label>Remarks</label>
        <textarea
          placeholder="Additional notes"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
      </section>

      {/* ================= ACTION ================= */}
      <div className="invoice-actions no-print">
        <button onClick={saveInvoice}>
          Save & Download Invoice
        </button>
      </div>

    </div>
  );
}
