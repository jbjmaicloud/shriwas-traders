import { useEffect, useState, useMemo } from "react";
import Swal from "sweetalert2";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { FaSearch, FaTimes } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import "./QuickInvoice.css";

export default function QuickInvoice() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("");
  const [cart, setCart] = useState([]);
  const [errors,setErrors] = useState({});
  const [customers,setCustomers] = useState([]);
const [suggestions,setSuggestions] = useState([]);
const [showSuggest,setShowSuggest] = useState(false);
const [paymentMode,setPaymentMode] = useState("CASH");
const [paymentRemark,setPaymentRemark] = useState("");
const [payments,setPayments] = useState([]);
const [paymentAmount,setPaymentAmount] = useState("");
const [pendingList,setPendingList] = useState([]);
const [showPending,setShowPending] = useState(false);
const [pendingTotal,setPendingTotal] = useState(0);
const [saving, setSaving] = useState(false);



/* ================= INVOICE DATE ================= */

const today = new Date();
const formatDate = d => d.toISOString().split("T")[0];

const [invoiceDate,setInvoiceDate] = useState(formatDate(today));


const formatDisplayDate = (date) => {
  const d = new Date(date);

  const day = String(d.getDate()).padStart(2,"0");
  const month = String(d.getMonth()+1).padStart(2,"0");
  const year = d.getFullYear();

  return `${day}/${month}/${year}`;
};



/* ================= MOBILE NORMALIZE ================= */
const normalizeMobile = (mobile) => {

  let clean = mobile.replace(/\D/g, "");

  if (clean.startsWith("91") && clean.length >= 12) {
    clean = clean.slice(2);
  }

  if (clean.startsWith("0") && clean.length >= 11) {
    clean = clean.slice(1);
  }

  return clean.slice(0, 10);
};

/* ================= MOBILE VALIDATION ================= */
const isValidMobile = (mobile) => {

  const clean = normalizeMobile(mobile);

  return /^[6-9]\d{9}$/.test(clean);
};

/* ================= VALIDATION ================= */
const validateField = (name, value) => {

  let error = "";

  if (name === "customer_name") {
    if (!value.trim()) {
      error = "Customer name required";
    } else if (!/^[A-Za-z\s]+$/.test(value)) {
      error = "Only letters allowed";
    }
  }

  if (name === "mobile_no") {

    if (!value.trim()) {
      error = "Mobile number required";
    } else if (!isValidMobile(value)) {
      error = "Enter valid mobile number (10 digit, starts with 6-9)";
    }

  }

  setErrors(prev => ({ ...prev, [name]: error }));
};

/* ================= HANDLE CHANGE ================= */
const handleChange = (field, value) => {

  /* ================= MOBILE ================= */
  if (field === "mobile_no") {

    // allow only numbers and +
    value = value.replace(/[^0-9+]/g, "");
  
    let clean = value.replace(/\D/g, "");
  
    // allow typing 12 digit (91 prefix)
    if (clean.startsWith("91")) {
      clean = clean.slice(0, 12);
    } else if (clean.startsWith("0")) {
      clean = clean.slice(0, 11);
    } else {
      clean = clean.slice(0, 10);
    }
  
    // DO NOT BLOCK HERE ❌ (important)
    value = value;
  
    /* RESET */
    setPendingList([]);
    setPendingTotal(0);
    setShowPending(false);
  }

  /* ================= NAME ================= */
  if (field === "customer_name") {
    value = value.replace(/[^A-Za-z\s]/g, "");
  }

  /* ================= SET STATE ================= */
  setCustomer(prev => ({
    ...prev,
    [field]: value
  }));

  /* ================= VALIDATE ================= */
  validateField(field, value);
};

/* ================= SEARCH CUSTOMER ================= */
const searchCustomer = async (text) => {

  const clean = normalizeMobile(text);

  if (text.length < 2 && clean.length < 3) {
    setSuggestions([]);
    setShowSuggest(false);
    return;
  }

  try {

    const res = await fetch(
      `https://api.mahayashada.org/shrivas/api/customers/search?term=${clean || text}`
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

/* ================= CHECK MOBILE EXISTS ================= */
const checkMobileExists = async (mobile) => {

  const clean = normalizeMobile(mobile);

  if (clean.length !== 10) return;

  try {

    const res = await fetch(
      `https://api.mahayashada.org/shrivas/api/customers/search?term=${clean}`
    );

    const data = await res.json();

    if (data.success && data.customers.length > 0) {

      const existing = data.customers.find(
        c => normalizeMobile(c.mobile_no) === clean
      );

      if (existing) {

        /* AUTO FILL */
        setCustomer(prev => ({
          ...prev,
          customer_name: existing.customer_name,
          mobile_no: existing.mobile_no,
          address: existing.address || ""
        }));

        /* CLEAR ERRORS */
        setErrors(prev => ({
          ...prev,
          mobile_no: "",
          customer_name: ""
        }));

        Swal.fire({
          icon: "info",
          title: "Existing Customer",
          text: "Customer auto-filled",
          timer: 1200,
          showConfirmButton: false
        });
      }
    }

  } catch (err) {
    console.log(err);
  }
};

/* ================= CUSTOMER STATE ================= */
const [customer, setCustomer] = useState({
  customer_name: "",
  mobile_no: "",
  vehicle_no: "",
  address: ""
});


 

  /* ================= DEFAULT DATE +30 ================= */
  /* ================= DEFAULT DATE +30 ================= */

  const commit = new Date();
  commit.setDate(commit.getDate() + 30);
  /* ================= BILLING ================= */
  const [billing,setBilling] = useState({
    loading:0,
    unloading:0,
    other:0,
    discount:0,
    committedDate: formatDate(commit),
    remarks:""
  });

  /* ================= SAFE NUMBER INPUT ================= */
  const handleNumber = (field, value) => {

    if (!/^\d*\.?\d{0,2}$/.test(value)) return;
  
    setBilling(prev => ({
      ...prev,
      [field]: value
    }));
  };

  /* ================= FETCH PRODUCTS ================= */
  useEffect(() => {
    fetch("https://api.mahayashada.org/shrivas/api/products")
      .then(res => res.json())
      .then(setProducts);
  }, []);

  /* ================= SEARCH FILTER ================= */
  const filteredProducts = useMemo(() => {

    if (!search.trim()) return [];
  
    const term = search.toLowerCase();
  
    return products.filter(p =>
      p.product_name?.toLowerCase().includes(term) ||
      p.size?.toLowerCase().includes(term)
    );
  
  }, [search, products]);

  /* ================= ADD PRODUCT ================= */
  const addProduct = (p)=>{

    if(p.available_count <= 0){
    Swal.fire("Out of stock");
    return;
    }
    
    setCart(prev=>{
    
    const exist = prev.find(i=>i.product_id===p.product_id);
    
    if(exist){
    
    if(exist.qty + 1 > p.available_count){
    Swal.fire("Cannot add more than available stock");
    return prev;
    }
    
    return prev.map(i=>
    i.product_id===p.product_id
    ? {...i, qty:i.qty+1}
    : i
    );
    
    }
    
    return [
    
    ...prev,
    
    {
    product_id:p.product_id,
    product_name:p.product_name,
    size:p.size,
    uom:p.uom,
    price:Number(p.price),
    qty:1,
    stock:p.available_count
    }
    
    ];
    
    });
    
    setSearch("");
    
    };

    const fetchPending = async () => {

      const mobile = customer.mobile_no;
const cleanMobile = mobile.replace(/^(\+91|0)/, "");

if (cleanMobile.length !== 10) {
  Swal.fire("Enter valid mobile number");
  return;
}
    
      try{
    
        const cleanMobile = mobile.replace(/^(\+91|0)/, "");
    
        const res = await fetch(
          `https://api.mahayashada.org/shrivas/api/invoice/pending/${cleanMobile}`
        );
    
        const data = await res.json();
    
     
        if(data.success && data.rows && data.rows.length > 0){
    
          const total = data.rows.reduce(
            (sum,p)=> sum + Number(p.pending_amount),0
          );
    
          setPendingList(data.rows);
          setPendingTotal(total);
          setShowPending(true);
    
        }else{
          setPendingList([]);
          setPendingTotal(0);
          setShowPending(false);
          Swal.fire("No pending found");
        }
    
      }catch(err){
        console.log(err);
        Swal.fire("Error fetching pending");
      }
    };
  /* ================= UPDATE ITEM ================= */
  const updateItem = (id, field, value) => {

    setCart(prev =>
      prev.map(i => {
  
        if (i.product_id !== id) return i;
  
        if (value === "") {
          return { ...i, [field]: "" };
        }
  
        /* ✅ ALLOW DECIMAL (3 DIGITS) */
        if (!/^\d*\.?\d{0,3}$/.test(value)) return i;
  
        const num = parseFloat(value);
  
        if (isNaN(num) || num < 0) return i;
  
        /* STOCK CHECK ONLY FOR QTY */
        if (field === "qty") {
          const product = products.find(p => p.product_id === id);
  
          if (product && num > product.available_count) {
            Swal.fire("Stock not available");
            return i;
          }
        }
  
        return { ...i, [field]: num };
      })
    );
  };

  /* ================= DELETE ITEM ================= */
  const removeItem = (id) => {
    setCart(prev => prev.filter(i => i.product_id !== id));
  };

  /* ================= DATE ================= */
  /* ================= DATE ================= */

const now = new Date();
const pad = n => n.toString().padStart(2,"0");

 /* ================= TOTAL ================= */

const itemsTotal = cart.reduce(
  (sum,i)=> sum + (parseFloat(i.qty) || 0) * (parseFloat(i.price) || 0),0
);

const extra =
  Number(billing.loading || 0) +
  Number(billing.unloading || 0) +
  Number(billing.other || 0);

const grandTotal = Math.max(0,
  itemsTotal + extra - Number(billing.discount || 0)
);

/* ===== NEW PAID CALCULATION ===== */

const totalPaid = payments.reduce(
  (sum,p)=> sum + Number(p.amount || 0),
0);

const pending = Math.max(0, grandTotal - totalPaid);

const addPayment = async () => {

  const amount = Number(paymentAmount);

  if(!amount || amount <= 0){
    return Swal.fire("Enter valid payment amount");
  }

  if(!/^\d+(\.\d{1,3})?$/.test(paymentAmount)){
    return Swal.fire("Enter valid amount (max 3 decimal)");
  }

  if(!paymentMode){
    return Swal.fire("Select payment mode");
  }

  if(amount > pending){
    return Swal.fire(
      `Payment cannot exceed pending amount ₹${pending}`
    );
  }

  /* ✅ CONFIRMATION ALERT */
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

  if(!confirm.isConfirmed) return;

  /* ✅ ADD PAYMENT */
  const newPayment = {
    id: Date.now(),
    payment_mode: paymentMode,
    amount: amount,
    remarks: paymentRemark || "-"
  };

  setPayments(prev => [...prev, newPayment]);

  setPaymentAmount("");
  setPaymentRemark("");

  /* OPTIONAL SUCCESS */
  Swal.fire({
    icon: "success",
    title: "Payment Added",
    timer: 1200,
    showConfirmButton: false
  });
};
  /* ================= AMOUNT IN WORDS ================= */
  const amountInWords = (num) => {

    if (!num || num === 0) return "Zero Rupees Only";
  
    const ones = ["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
    const tens = ["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
  
    const convert = (n) => {
      let str = "";
  
      if (n >= 100) {
        str += ones[Math.floor(n / 100)] + " Hundred ";
        n %= 100;
      }
  
      if (n >= 20) {
        str += tens[Math.floor(n / 10)] + " ";
        n %= 10;
      }
  
      if (n > 0) {
        str += ones[n] + " ";
      }
  
      return str;
    };
  
    /* ===== SPLIT RUPEES & PAISE ===== */
    const rupees = Math.floor(num);
    const paise = Math.round((num - rupees) * 100);
  
    let result = "";
  
    let number = rupees;
  
    const lakh = Math.floor(number / 100000);
    number %= 100000;
  
    const thousand = Math.floor(number / 1000);
    number %= 1000;
  
    if (lakh) result += convert(lakh) + "Lakh ";
    if (thousand) result += convert(thousand) + "Thousand ";
    if (number) result += convert(number);
  
    result = result.trim() + " Rupees";
  
    /* ===== ADD PAISE ===== */
    if (paise > 0) {
      result += " and " + convert(paise).trim() + " Paise";
    }
  
    return result + " Only";
  };
  /* ================= INVOICE NO ================= */
  const generateInvoiceNo = () =>
    pad(now.getFullYear()%100)+
    pad(now.getMonth()+1)+
    pad(now.getDate())+
    pad(now.getHours())+
    pad(now.getMinutes())+
    pad(now.getSeconds());

  /* ================= SAVE ================= */
  const saveInvoice = async (mode = "download") => {

    if (saving) return;     // ✅ ADD
    setSaving(true);  

  /* ===== VALIDATIONS ===== */
  const cleanMobile = normalizeMobile(customer.mobile_no);

if (!isValidMobile(cleanMobile)) {
  setSaving(false);
  return Swal.fire({
    icon: "error",
    title: "Invalid Mobile",
    text: "Enter valid mobile number"
  });
}

/* SEND CLEAN MOBILE */
customer.mobile_no = cleanMobile;





    if (cart.length === 0)
    return Swal.fire("Add at least one product");

    if (Number(billing.discount || 0) > (itemsTotal + extra)) {
      return Swal.fire({
        icon: "error",
        title: "Invalid Discount",
        text: "Discount cannot exceed total amount"
      });
    }

  /* PAYMENT VALIDATION */
if (totalPaid > grandTotal) {
  alert(`Paid amount cannot exceed the total amount (₹${grandTotal}).`);
  return;
}

  if (!billing.committedDate)
    return Swal.fire("Select committed date");
/* ITEM VALIDATION */
for (const item of cart) {

  if (!item.qty || Number(item.qty) <= 0) {
    alert(`Please enter quantity for ${item.product_name}`);
    return;
  }

  if (item.price === "" || item.price === null || item.price === undefined) {
    return Swal.fire({
      icon:"warning",
      title:"Price Missing",
      text:`Please enter price for ${item.product_name} ${item.size}`
    });
  }

}


  if (Object.values(errors).some(e => e))
    return Swal.fire("Fix validation errors first");

    if(!invoiceDate){
      return Swal.fire({
      icon:"warning",
      title:"Invoice Date Required",
      text:"Please select invoice date"
      });
      }
   

/* ===== ITEM VALIDATION ===== */

for (const item of cart) {

  if (!item.qty || Number(item.qty) <= 0) {
    return Swal.fire({
      icon:"warning",
      title:"Quantity Missing",
      text:`Please enter quantity for ${item.product_name} ${item.size}`
    });
  }

 

}

/* ===== COMMITTED DATE VALIDATION ===== */

const selectedDate = new Date(billing.committedDate);
const currentDate = new Date();

currentDate.setHours(0,0,0,0);
selectedDate.setHours(0,0,0,0);

if(selectedDate < currentDate){
return Swal.fire({
icon:"warning",
title:"Invalid Committed Date",
text:"Committed date cannot be before today"
});
}


  /* ===== GENERATE INVOICE NUMBER ===== */

  const newNo = generateInvoiceNo();
  setInvoiceNo(newNo);


 
    
    /* ================= SAVE DB ================= */
    const res = await fetch(
      "https://api.mahayashada.org/shrivas/api/invoice/create",
      {
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({
          invoiceNo:newNo,
          invoiceDate: invoiceDate,
          customer,
          vehicleNo:customer.vehicle_no,
          loadingCharges:billing.loading,
          unloadingCharges:billing.unloading,
          otherExpenses:billing.other,
          discountAmount:billing.discount,
          amountPaid: totalPaid,
          payments: payments,
          committedDate:billing.committedDate,
          remarks:billing.remarks,
          cart
        })
      }
    );
  
    const data = await res.json();
  if(!data.success){
    setSaving(false);     // ✅ ADD (IMPORTANT)
    return Swal.fire("Save failed");
  }

  /* ================= FETCH PENDING FOR PDF ================= */

let pdfPendingList = [];

if(customer.mobile_no){

  try{

    const cleanMobile = customer.mobile_no.replace(/^(\+91|0)/, "");

    const res = await fetch(
      `https://api.mahayashada.org/shrivas/api/invoice/pending/${cleanMobile}`
    );

    const data = await res.json();

    if(data.success && data.rows){
      pdfPendingList = data.rows;
    }

  }catch(err){
    console.log("PDF Pending Fetch Error:", err);
  }
}
  
    /* ================= PDF GENERATION ================= */
  /* ================= PDF GENERATOR ================= */

const pdf = new jsPDF();

let y = 15;

/* ================= HEADER ================= */

// Company Name (Left)
pdf.setFont("helvetica","bold");
pdf.setFontSize(16);
pdf.text("Shriwas Traders",14,y);

// DELIVERY CHALLAN (Slightly Right)
pdf.setFontSize(10);
pdf.text("DELIVERY CHALLAN",115,y,{ align:"center" });

// Right Meta
pdf.setFont("helvetica","normal");
pdf.setFontSize(10);
pdf.text(`Invoice No: INV-${newNo}`,196,y,{ align:"right" });
pdf.text(`Date: ${formatDisplayDate(invoiceDate)}`,196,y+5,{ align:"right" });

// Controlled spacing (reduced)
y += 6;


/* ================= ADDRESS ================= */

pdf.setFontSize(11);

const address =
"GRXW+RG9, Bidkar Ward, Sindhi Colony,\nHinganghat, Maharashtra – 442301\nMobile No. +91 9881737001, +91 9881737003";

const addressLines = pdf.splitTextToSize(address,95);

pdf.text(addressLines,14,y);

// Move exactly below mobile (tight line height)
y += addressLines.length * 4;   // changed 6 → 5

// Immediate line (no extra blank gap)
pdf.line(14,y,196,y);

y += 2;   // small breathing space for next section

/* ================= CUSTOMER ================= */

y += 2;   // small top gap 

pdf.setFont("helvetica","bold");
pdf.setFontSize(11);
pdf.text("Customer Details",14,y);

y += 4;
pdf.line(14,y,196,y);

y += 5;

pdf.setFont("helvetica","normal");
pdf.setFontSize(10);

// Row 1 (Name, Mobile, Vehicle in same line)
pdf.text(`Name: ${customer.customer_name || "-"}`,14,y);
pdf.text(`Mobile: ${customer.mobile_no || "-"}`,90,y);
pdf.text(`Vehicle: ${customer.vehicle_no || "-"}`,150,y);

y += 6;

// Address
const custAddress = pdf.splitTextToSize(
  `Place Of Supply: ${customer.address || "-"}`,
  170
);

pdf.text(custAddress,14,y);

// Move exactly below address
y += custAddress.length * 5;

pdf.line(14,y,196,y);

y += 3;

/* ================= TABLE ================= */

const rows = cart.map((item,i)=>[
  i + 1,
  `${item.product_name || ""} ${item.size || ""}`,
  item.qty,
  item.uom || "-",
  item.price,
  ((Number(item.qty)||0) * (Number(item.price)||0)).toFixed(2)
]);

autoTable(pdf,{

startY: y,

head:[[
"#",
"Item",
"Qty",
"Unit",
"Rate",
"Amount"
]],

body: rows,

styles:{
fontSize:9,
cellPadding:2
},

headStyles:{
fillColor:[0,0,0],
textColor:255,
fontStyle:"bold",
halign:"center"
},

columnStyles:{

0:{ halign:"center", cellWidth:10 },  // #
1:{ halign:"left",   cellWidth:70 },  // Item
2:{ halign:"center", cellWidth:20 },  // Qty
3:{ halign:"center", cellWidth:20 },  // Unit
4:{ halign:"center",  cellWidth:30 },  // Rate
5:{ halign:"center",  cellWidth:30 }   // Amount

}

});

y = pdf.lastAutoTable.finalY;
/* ================= OTHER CHARGES ================= */

// Small controlled gap
y += 6;

pdf.setFont("helvetica","bold");
pdf.setFontSize(11);
pdf.text("Other Charges",14,y);

y += 4;
pdf.line(14,y,196,y);

y += 5;

pdf.setFont("helvetica","normal");
pdf.setFontSize(10);

pdf.text(`Loading Charges: ${billing.loading || 0}`,14,y);
pdf.text(`Unloading Charges: ${billing.unloading || 0}`,80,y);
pdf.text(`Freight Charges: ${billing.other || 0}`,150,y);

y += 5;

/* ================= SUMMARY ROW ================= */

// LINE
pdf.line(14, y, 196, y);

y += 4;

const leftX = 14;
const centerX = 95;   // थोड़ा left (better spacing like ViewInvoice)
const rightX = 196;

pdf.setFont("helvetica","bold");
pdf.setFontSize(11);

/* ===== DISCOUNT ===== */
pdf.text(`Discount: Rs. ${billing.discount || 0}`, leftX, y);

/* ===== TOTAL ===== */
pdf.text(`Total: Rs. ${grandTotal}`, centerX, y, { align:"center" });

/* ===== IN WORDS (PERFECT ALIGNMENT) ===== */

const blockWidth = 80;   // more space (same as ViewInvoice)
const startX = rightX - blockWidth;

const label = "In Words:";
const labelWidth = pdf.getTextWidth(label) + 2;

// Split VALUE properly
let valueLines = pdf.splitTextToSize(
  amountInWords(grandTotal),
  blockWidth - labelWidth
);

/* FORCE MAX 2 LINES */
if (valueLines.length > 2) {
  valueLines = [
    valueLines.slice(0, valueLines.length - 1).join(" "),
    valueLines[valueLines.length - 1]
  ];
}

/* ===== PRINT ===== */

// LABEL (BOLD)
pdf.setFont("helvetica","bold");
pdf.text(label, startX, y);

// VALUE (NORMAL - SAME LINE)
pdf.setFont("helvetica","normal");
pdf.text(valueLines[0], startX + labelWidth, y);

// NEXT LINE (ALIGNED PERFECTLY)
if (valueLines[1]) {
  pdf.text(valueLines[1], startX + labelWidth, y + 5);
}

/* MOVE CURSOR */
y += (valueLines.length * 5) + 2;

/* ================= BILLING SUMMARY ================= */

pdf.setFont("helvetica","bold");
pdf.setFontSize(11);
pdf.text("Billing Summary",14,y);

y += 4;
pdf.line(14,y,196,y);

y += 6;

pdf.setFont("helvetica","normal");
pdf.setFontSize(10);

/* ===== ROW 1 : TOTALS ===== */

/* ===== ROW 1 : TOTALS ===== */

pdf.text(`Payable Net Amount : ${grandTotal}`,14,y);
pdf.text(`Pending Amount : ${pending}`,90,y);

/* SHOW COMMITTED DATE OR CLEARING DATE */

if(pending > 0){

pdf.text(
`Committed Date : ${
billing.committedDate
? formatDisplayDate(billing.committedDate)
: "-"
}`,
150,
y
);

}
else{

pdf.text(
`Clearing Date : ${formatDisplayDate(new Date())}`,
150,
y
);

}

y += 6;


/* ===== ROW 2 : PAYMENT MODES (ALIGNED LIKE ROW 1) ===== */

/* GROUP + SUM */
const paymentTotals = {};

payments.forEach(p => {
  const mode = (p.payment_mode || "").toUpperCase();

  if (!paymentTotals[mode]) {
    paymentTotals[mode] = 0;
  }

  paymentTotals[mode] += Number(p.amount || 0);
});

/* FIXED COLUMN POSITIONS (same as above row) */
const col1 = 14;   // LEFT
const col2 = 90;   // CENTER
const col3 = 150;  // RIGHT

let rowY = y;

/* PRINT IN SAME ALIGNMENT */
if (paymentTotals["CASH"]) {
  pdf.text(`CASH : ${paymentTotals["CASH"].toFixed(2)}`, col1, rowY);
}

if (paymentTotals["UPI"]) {
  pdf.text(`UPI : ${paymentTotals["UPI"].toFixed(2)}`, col2, rowY);
}

if (paymentTotals["NEFT"]) {
  pdf.text(`NEFT : ${paymentTotals["NEFT"].toFixed(2)}`, col3, rowY);
}

/* NEXT LINE IF MORE MODES */
rowY += 5;

if (paymentTotals["RTGS"]) {
  pdf.text(`RTGS : ${paymentTotals["RTGS"].toFixed(2)}`, col1, rowY);
}

if (paymentTotals["CHEQUE"]) {
  pdf.text(`CHEQUE : ${paymentTotals["CHEQUE"].toFixed(2)}`, col2, rowY);
}

y = rowY + 5;
/* ================= PAYMENT HISTORY ================= */

/* ================= PAYMENT HISTORY ================= */

pdf.setFont("helvetica","bold");
pdf.setFontSize(11);
pdf.text("Payment History",14,y);

y += 3;
pdf.line(14,y,196,y);

y += 4;

pdf.setFont("helvetica","normal");

if(payments.length){

  autoTable(pdf,{

    startY: y,
    tableWidth: 182,
  
    head: [["#", "Date", "Amount", "Mode", "Remark"]],
  
    body: payments.map((p,i)=>[
      i+1,
      formatDisplayDate(new Date()),
      `${Number(p.amount || 0).toFixed(2)}`,
      p.payment_mode || p.mode || "-",
      p.remarks || "-"
    ]),
  
    styles:{
      fontSize:9,
      cellPadding:3,
      valign:"middle"
    },
  
    headStyles:{
      fillColor:[0,0,0],
      textColor:255,
      fontStyle:"bold",
      halign:"center"
    },
  
    alternateRowStyles:{
      fillColor:[245,245,245]
    },
  
    columnStyles:{
      0:{cellWidth:15, halign:"center"},  // #
      1:{cellWidth:35, halign:"center"},  // Date
      2:{cellWidth:35, halign:"center"},   // Amount
      3:{cellWidth:35, halign:"center"},  // Mode
      4:{cellWidth:62, halign:"center"}     // Remark (fixed alignment)
    }
  
  });

  y = pdf.lastAutoTable.finalY + 6;

}

/* ================= GENERAL REMARKS ================= */

if (billing.remarks) {

pdf.setFont("helvetica","bold");
pdf.text("Remarks:",14,y);

y += 4;

pdf.setFont("helvetica","normal");

const lines = pdf.splitTextToSize(billing.remarks,180);

pdf.text(lines,14,y);

y += lines.length * 4;

}
/* ================= PENDING MESSAGE ================= */

/* ================= PENDING MESSAGE ================= */

if (pdfPendingList.length > 0) {

  const totalPending = pdfPendingList.reduce(
    (sum,p)=> sum + Number(p.pending_amount),0
  );

  if(totalPending > 0){

    y += 5;

    pdf.setFont("helvetica","normal");
    pdf.setFontSize(10);

    /* ✅ SIMPLE 2 LINE TEXT (NO SPLIT ISSUE) */
    pdf.text(
      `Your pending amount till last invoice is : ${totalPending.toLocaleString("en-IN")}.`,
      14,
      y
    );

    y += 5;

    pdf.text(
      "Please clear it as soon as possible.",
      14,
      y
    );

    y += 2;

  }
}

/* ================= FOOTER ================= */

y += 2;

pdf.line(14,y,196,y);

y += 5;

pdf.setFontSize(10);
pdf.setFont("helvetica","normal");
pdf.text("Thank you for your business!",14,y);

y += 4;

pdf.setFont("helvetica","italic");
pdf.text("Visit Again!",14,y);
/* ================= FINAL ACTION ================= */

/* ================= FINAL ACTION ================= */

const safeName = (customer.customer_name || "Customer")
  .replace(/\s+/g,"_");

const fileName = `${safeName}_INV-${newNo}.pdf`;

if(mode === "print"){

  const blob = pdf.output("blob");
  const url = URL.createObjectURL(blob);

  const win = window.open(url);

  win.onload = () => {
    win.focus();
    win.print();
  };

}else{

  pdf.save(fileName);

}


/* ================= RESET FORM ================= */

setCart([]);

setCustomer({
  customer_name: "",
  mobile_no: "",
  vehicle_no: "",
  address: ""
});

setBilling({
  loading:0,
  unloading:0,
  other:0,
  discount:0,
  committedDate: formatDate(commit),
  remarks:""
});

setPayments([]);
setPaymentAmount("");
setPaymentRemark("");

setSearch("");
setInvoiceNo("");
setErrors({});

/* ✅ ADD THIS */
setPendingList([]);
setPendingTotal(0);
setShowPending(false);
setSaving(false);
};





  
  /* ================= UI ================= */
  return (
    <section className="quick-page">

    
      {/* INVOICE PDF AREA */}
      <div id="invoice-pdf">

     {/* ================= PROFESSIONAL HEADER ================= */}

<div className="invoice-header">

  <div className="invoice-left">
    <h1>Shriwas Traders</h1>
    <p>
      GRXW+RG9, Bidkar Ward, Sindhi Colony,
      Hinganghat, Maharashtra – 442301
    </p>
    <p>Mobile No: +91 9881737001, +91 9881737003</p>
  </div>


  <div className="invoice-right">
    <p><strong>Invoice No:</strong> INV-{invoiceNo}</p>
    <div className="invoice-date-row">

<p>
<strong>Date:</strong> {formatDisplayDate(invoiceDate)}
</p>

<input
type="date"
value={invoiceDate}
onChange={(e)=>{

const value = e.target.value;

/* PREVENT EMPTY DATE */
if(!value){
Swal.fire("Invoice date cannot be empty");
return;
}

setInvoiceDate(value);

}}
className="hidden-date-input"
id="invoiceDatePicker"
/>

<button
className="calendar-btn"
onClick={() => document.getElementById("invoiceDatePicker").showPicker()}
>
📅
</button>

</div>
  </div>

</div>

<div className="invoice-divider"></div>


        {/* CUSTOMER */}
      {/* CUSTOMER DETAILS */}
<div className="customer-box">

<h3 className="section-title">Customer Details</h3>

<div className="customer-grid">

  {/* NAME FIELD */}
  <div className="input-group">
    <label>Customer Name</label>

    <input
      type="text"
      value={customer.customer_name}
      onChange={e=>{
        const val=e.target.value;
        handleChange("customer_name",val);
        searchCustomer(val);
      }}
      onFocus={()=> suggestions.length && setShowSuggest(true)}
      onBlur={()=> setTimeout(()=>setShowSuggest(false),200)}
      autoComplete="off"
    />

    {errors.customer_name && (
      <span className="err">{errors.customer_name}</span>
    )}

    {/* SUGGESTIONS */}
    {showSuggest && suggestions.length>0 && (
      <div className="cust-dropdown">

        {suggestions.map((c,i)=>(
          <div
            key={i}
            className="cust-item"
            onClick={()=>{

              const mobile = c.mobile_no || "";
            
              setCustomer(prev=>({
                ...prev,
                customer_name:c.customer_name,
                mobile_no:mobile,
                address:c.address || ""
              }));
            
              /* ✅ FIX: CLEAR OLD ERROR */
              validateField("mobile_no", mobile);
              validateField("customer_name", c.customer_name);
            
              setErrors(prev => ({
                ...prev,
                mobile_no: "",
                customer_name: ""
              }));
            
              setSuggestions([]);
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


  {/* MOBILE FIELD */}
  <div className="input-group">
    <label>Mobile Number</label>

    <input
      type="text"
      value={customer.mobile_no}
      onChange={e=>{
        const val = e.target.value;
        handleChange("mobile_no", val);
        searchCustomer(val);
        checkMobileExists(val);
      }}
      autoComplete="off"
    />

    {errors.mobile_no && (
      <span className="err">{errors.mobile_no}</span>
    )}
  </div>


 


 {/* VEHICLE */}
<div className="input-group">

<label>Vehicle No</label>

<div className="vehicle-row">

  {/* INPUT */}
  <input
    type="text"
    value={customer.vehicle_no}
    onChange={e =>
      setCustomer({
        ...customer,
        vehicle_no: e.target.value
      })
    }
  />

  {/* BUTTON (BEFORE CLICK) */}
  {!showPending && (
    <button
      className="view-pending-btn"
      onClick={fetchPending}
      disabled={!customer.mobile_no || customer.mobile_no.length < 10}
    >
      View Pending
    </button>
  )}

  {/* TEXT (AFTER CLICK) */}
  {showPending && pendingTotal > 0 && (
    <span className="pending-total-text"> Total Pending Amount:
      ₹ {pendingTotal.toLocaleString("en-IN")}
    </span>
  )}

</div>

</div>
</div>


{/* ADDRESS */}
<div className="input-group full">
  <label>Place Of Supply</label>
  <textarea
    value={customer.address}
    onChange={e=>setCustomer({...customer,address:e.target.value})}
  />
</div>

</div>


         {/* SEARCH BOX */}
       {/* ================= PRODUCT SEARCH ================= */}

<div className="qi-search-container">

<label className="qi-search-label">Add Product</label>

<div className="qi-search-input-wrap">

  <FaSearch className="qi-search-icon"/>

  <input
    className="qi-search-input"
    placeholder="Search product name or size..."
    value={search}
    onChange={(e)=>setSearch(e.target.value)}
  />

  {search && (
    <FaTimes
      className="qi-search-clear"
      onClick={()=>setSearch("")}
    />
  )}

</div>


{filteredProducts.length > 0 && (

<div className="qi-search-dropdown">

{filteredProducts.map(p => (

<div
key={p.product_id}
className="qi-search-item"
onClick={()=>addProduct(p)}
>

<div className="qi-item-name">
{p.product_name} {p.size}
</div>

<div className="qi-item-meta">
UOM: {p.uom || "-"} • Stock: {p.available_count}
</div>

</div>

))}

</div>

)}

</div>
        {/* TABLE */}
        {/* ================= TABLE ================= */}

<table className="invoice-table">

<thead>

<tr>
<th>#</th>
<th>Item</th>
<th>Qty</th>
<th>Unit</th>
<th>Rate</th>
<th>Amount</th>
<th></th>
</tr>

</thead>

<tbody>

{cart.map((item,i)=>(

<tr key={item.product_id}>

<td>{i+1}</td>

<td className="item-name">
{item.product_name} {item.size}
</td>

{/* QTY FIRST */}
<td>

<input
  type="number"
  step="0.001"
  min="0"
  value={item.qty === "" ? "" : item.qty}
  onChange={(e)=>
    updateItem(item.product_id,"qty",e.target.value)
  }
/>

</td>

{/* UNIT AFTER QTY */}
<td className="text-center">
{item.uom || "-"}
</td>

<td>

<input
  type="number"
  step="0.01"
  min="0"
  value={item.price === "" ? "" : item.price}
  onChange={(e)=>
    updateItem(item.product_id,"price",e.target.value)
  }
/>

</td>

<td className="amount">
₹ {((Number(item.qty)||0) * (Number(item.price)||0)).toFixed(2)}
</td>

<td>

<button
className="delete-btn"
onClick={()=>removeItem(item.product_id)}
>
✕
</button>

</td>

</tr>

))}

</tbody>

</table>
{/* ================= Other Charges ================= */}

<div className="charges-wrapper">

  <h1 className="billing-title">Other Charges</h1>
  <div className="billing-line"></div>

  <div className="billing-grid">

    <div className="field">
      <label>Loading Charges</label>
      <input
       type="text"
       inputMode="numeric"
        min="0"
        value={billing.loading || ""}
        onChange={e => handleNumber("loading", e.target.value)}
      />
    </div>

    <div className="field">
      <label>Unloading Charges</label>
      <input
       type="text"
       inputMode="numeric"
        min="0"
        value={billing.unloading || ""}
        onChange={e => handleNumber("unloading", e.target.value)}
      />
    </div>

    <div className="field">
      <label>Freight Charges</label>
      <input
       type="text"
       inputMode="numeric"
        min="0"
        value={billing.other || ""}
        onChange={e => handleNumber("other", e.target.value)}
      />
    </div>

  </div>
</div>


{/* ================= BILL SUMMARY LINE ================= */}

<div className="summary-divider"></div>

<div className="modern-summary">

  {/* DISCOUNT */}
  <div className="summary-item discount-item">
    <span className="label"> Instance Discount</span>
    <input
      type="text"
      inputMode="numeric"
      value={billing.discount || ""}
      onChange={e => handleNumber("discount", e.target.value)}
      placeholder=" 0"
    />
  </div>

  {/* TOTAL */}
  <div className="summary-item total-item">
 
    <div className="value total-value">
       Total Amount : ₹ {grandTotal}
    </div>
  </div>

  {/* AMOUNT IN WORDS */}
  <div className="summary-item words-item">
    <span className="label">Amount in Words</span>
    <div className="value words-value">
      {amountInWords(grandTotal)}
    </div>
  </div>

 

</div>

{/* ================= BILLING SUMMARY ================= */}

<div className="billing-wrapper">

<h1 className="billing-title">Billing Summary</h1>
<div className="billing-line"></div>

<div className="billing-grid">

{/* PAYABLE */}
<div className="field">
<label>Payable Net Amount</label>
<input value={grandTotal} readOnly />
</div>

{/* PENDING */}
<div className="field">
<label>Pending Amount</label>
<input value={pending} readOnly />
</div>

{/* COMMITTED DATE */}
{pending > 0 && (
<div className="field">

<label>Committed Date</label>

<input
type="date"
min={formatDate(today)}
max={formatDate(new Date(today.getFullYear()+1,11,31))}
value={billing.committedDate}
onChange={(e)=>{

const value = e.target.value;

if(!value){
Swal.fire("Committed date required");
return;
}

const selected = new Date(value);
const now = new Date();

now.setHours(0,0,0,0);

if(selected < now){
Swal.fire("Committed date cannot be in the past");
return;
}

setBilling(prev=>({
...prev,
committedDate:value
}));

}}
/>

</div>
)}

{/* CLEARING DATE */}
{pending === 0 && (

<div className="field">

<label>Clearing Date</label>

<input
type="date"
value={formatDate(new Date())}
readOnly
/>

</div>

)}





{/* PAYMENT MODE */}
<div className="field">

<label>Payment Mode</label>

<select
value={paymentMode}
onChange={e=>setPaymentMode(e.target.value)}
>

<option value="CASH">Cash</option>
<option value="UPI">UPI</option>
<option value="NEFT">NEFT</option>
<option value="RTGS">RTGS</option>
<option value="CHEQUE">Cheque</option>

</select>

</div>

</div>


{/* ================= PAYMENT INPUT ================= */}

{/* ================= PAYMENT INPUT ================= */}

<div className="billing-row">

<div className="field">

<label>Payment Amount</label>

<input
type="text"
inputMode="numeric"
value={paymentAmount}
onChange={(e)=>setPaymentAmount(e.target.value)}
placeholder="Enter payment amount"
/>

</div>

<div className="field">

<label>Payment Remark</label>

<input
type="text"
value={paymentRemark}
onChange={(e)=>setPaymentRemark(e.target.value)}
placeholder="Optional"
/>

</div>

<div className="field">

<button
className="add-payment-btn"
onClick={addPayment}
disabled={pending === 0}
>
Add Payment
</button>

</div>

</div>



{/* FINAL GENERAL REMARK */}

<div className="remarks-box">

<label>Remarks</label>

<textarea
value={billing.remarks}
onChange={e =>
setBilling(prev=>({
...prev,
remarks:e.target.value
}))
}
/>

</div>
</div>
</div>
{/* ================= PAYMENT HISTORY ================= */}

{/* ================= PAYMENT HISTORY ================= */}

{payments.length > 0 && (

<div className="pending-history mt-3">

  <h3 className="billing-title">Payment History</h3>
  <div className="billing-line"></div>

  <table className="pending-table">

    <thead>
      <tr>
        <th>#</th>
        <th>Date</th>
        <th>Amount</th>
        <th>Mode</th>
        <th>Remark</th>
        <th></th>
      </tr>
    </thead>

    <tbody>

      {payments.map((p,i)=>(
        <tr key={p.id}>

          <td>{i+1}</td>

          <td>{formatDisplayDate(new Date())}</td>

          <td style={{color:"#059669",fontWeight:"600"}}>
            ₹ {Number(p.amount).toLocaleString("en-IN")}
          </td>

          <td>{p.payment_mode}</td>

          <td>{p.remarks || "-"}</td>

          <td>
            <button
              className="remove-payment"
              onClick={()=>removePayment(p.id)}
            >
              ✕
            </button>
          </td>

        </tr>
      ))}

    </tbody>

  </table>

</div>

)}





{/* ================= ACTION BUTTONS ================= */}

<div className="action-buttons">

<button
  className="download-btn"
  onClick={()=>saveInvoice("download")}
  disabled={saving}
>
  {saving ? "Saving..." : "Save & Download"}
</button>

<button
  className="download-btn"
  onClick={()=>saveInvoice("print")}
  disabled={saving}
>
  {saving ? "Saving..." : "Save & Print"}
</button>

</div>
    </section>
  );
}
