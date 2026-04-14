import { useState, useEffect, useMemo } from "react";
import Swal from "sweetalert2";
import { FaSearch, FaTimes } from "react-icons/fa";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useParams, useNavigate } from "react-router-dom";
import "./PurchaseBill.css";

export default function PurchaseBill(){

  const formatDisplayDate = (date) => {
    if(!date) return "-";
  
    const d = new Date(date);
  
    const day = String(d.getDate()).padStart(2,"0");
    const month = String(d.getMonth()+1).padStart(2,"0");
    const year = d.getFullYear();
  
    return `${day}/${month}/${year}`;
  };

  const { id } = useParams(); // 🔥 for edit
  const navigate = useNavigate();

/* ================= BILL NO ================= */

const generateBillNo = ()=>{
const d=new Date();
return "PB-"+d.getFullYear().toString().slice(2)
+(d.getMonth()+1).toString().padStart(2,"0")
+d.getDate().toString().padStart(2,"0")
+d.getHours().toString().padStart(2,"0")
+d.getMinutes().toString().padStart(2,"0")
+d.getSeconds().toString().padStart(2,"0");
};

/* ================= STATES ================= */

const [products,setProducts] = useState([]);
const [search,setSearch] = useState("");
const [cart,setCart] = useState([]);
const [results,setResults] = useState([]);
const [loading,setLoading] = useState(false);
const [saving,setSaving] = useState(false);
const [companyResults,setCompanyResults] = useState([]);
const [showCompany,setShowCompany] = useState(false);

const today = new Date();
const localDate = today.getFullYear() + "-" +
  String(today.getMonth()+1).padStart(2,"0") + "-" +
  String(today.getDate()).padStart(2,"0");

const [bill,setBill] = useState({
  billNo:generateBillNo(),
  company:"",
  vehicle:"",
  date: localDate, // ✅ FIXED
  freight:0,
  hamali:0,
  other:0,
  remarks:""
});


  useEffect(()=>{

    const timer = setTimeout(()=>{
  
      if(!bill.company.trim()){
        setCompanyResults([]);
        return;
      }
  
      fetch(`https://api.mahayashada.org/shrivas/api/purchase/companies/search?q=${bill.company}`)
      .then(r=>r.json())
      .then(data=>{
        setCompanyResults(data);
        setShowCompany(true);
      });
  
    },300);
  
    return ()=>clearTimeout(timer);
  
  },[bill.company]);

/* ================= FETCH PRODUCTS ================= */

useEffect(()=>{

  if(!search.trim()){
  setResults([]);
  return;
  }
  
  const controller = new AbortController();
  
  const timer = setTimeout(async()=>{
  
  try{
  
  setLoading(true);
  
  const res = await fetch(
  `https://api.mahayashada.org/shrivas/api/products/search?q=${encodeURIComponent(search)}`,
  { signal: controller.signal }
  );
  
  if(!res.ok) throw new Error("Failed");
  
  const data = await res.json();
  
  setResults(Array.isArray(data) ? data : []);
  
  }catch(err){
  
  if(err.name !== "AbortError"){
  console.error("Search error:",err);
  setResults([]);
  }
  
  }finally{
  setLoading(false);
  }
  
  },250); // faster debounce
  
  
  return ()=>{
  
  clearTimeout(timer);
  controller.abort(); // cancel previous request
  
  };
  
  },[search]);

/* ================= SEARCH ================= */

const filtered = useMemo(()=>{
if(!search.trim()) return [];
return products.filter(p=>
`${p.product_name} ${p.size} ${p.brand}`
.toLowerCase()
.includes(search.toLowerCase())
);
},[search,products]);


useEffect(()=>{

  if(!id) return; // create mode skip

  fetch(`https://api.mahayashada.org/shrivas/api/purchase/${id}`)
  .then(res=>res.json())
  .then(data=>{

    if(!data.success) return;

    const b = data.bill;

    setBill({
      billNo: b.bill_no,
      company: b.company_name,
      vehicle: b.vehicle_no || "",
      date: b.bill_date,
      freight: b.freight_charges || 0,
      hamali: b.hamali_charges || 0,
      other: b.other_expenses || 0,
      remarks: b.remarks || ""
    });

    setCart(
      data.items.map(i=>({
        product_id:i.product_id,
        product_name:i.product_name,
        size:i.size,
        uom:i.uom,
        qty:i.quantity,
        rate:i.purchase_price
      }))
    );

  });

},[id]);

/* ================= ADD PRODUCT ================= */

const addProduct = (p) => {

  setCart(prev => {

    const exist = prev.find(i => i.product_id === p.product_id);

    if (exist) {

      return prev.map(i =>
        i.product_id === p.product_id
          ? { ...i, qty: (Number(i.qty) || 0) + 1 }
          : i
      );
    }

    return [
      ...prev,
      {
        product_id: p.product_id,
        product_name: p.product_name,
        size: p.size,
        uom: p.uom,
        qty: 1,
        rate: ""
      }
    ];
  });

  setSearch("");
  setResults([]);
};
/* ================= UPDATE ITEM ================= */

/* ================= UPDATE ITEM ================= */

const updateItem = (id, field, value) => {

  if (value === "") {
    setCart(prev =>
      prev.map(item =>
        item.product_id === id
          ? { ...item, [field]: "" }
          : item
      )
    );
    return;
  }

  if (!/^\d*\.?\d{0,3}$/.test(value)) return;

  let num = parseFloat(value);

  if (isNaN(num) || num < 0) return;

  num = Number(num.toFixed(3));

  setCart(prev =>
    prev.map(item =>
      item.product_id === id
        ? { ...item, [field]: num }
        : item
    )
  );
};


/* ================= REMOVE ITEM ================= */

const removeItem = (id) => {
  setCart(prev => prev.filter(i => i.product_id !== id));
};

/* ================= TOTAL ================= */

const total = cart.reduce(
(sum,i)=> sum + ((Number(i.qty)||0)*(Number(i.rate)||0)),
0
);

const grandTotal =
total +
(Number(bill.freight)||0) +
(Number(bill.hamali)||0) +
(Number(bill.other)||0);

/* ================= VALIDATE ================= */

const validate = () => {

  if (!bill.company.trim())
    return "Enter company name";

  if (cart.length === 0)
    return "Add at least one product";

  for (const item of cart) {

    if (!item.qty || Number(item.qty) <= 0)
      return `Enter valid quantity for ${item.product_name}`;

   

  }

  return null;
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
doc.text(`Bill No: ${bill.billNo}`, right, y, { align: "right" });

y += 6;

/* ADDRESS */
doc.setFont("helvetica","normal");
doc.setFontSize(10);

doc.text("GRXW+RG9, Bidkar Ward, Sindhi Colony", left, y);
doc.text(
  `Date: ${formatDisplayDate(bill.date)}`,
  right,
  y,
  { align: "right" }
);

y += 5;

doc.text("Hinganghat, Maharashtra – 442301", left, y);

y += 5;

doc.text("Mobile No: +91 9881737001, +91 9881737003", left, y);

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

doc.text(`Company Name: ${bill.company}`, left, y);
doc.text(`Vehicle No: ${bill.vehicle || "-"}`, 110, y);

y += 4;
    /* ================= ITEMS TABLE ================= */

/* ================= ITEMS TABLE ================= */

autoTable(doc,{
  startY: y,
  
  head:[["#", "Item", "UOM", "Qty", "Rate", "Amount"]],
  
  body: cart.map((it,i)=>[
    i+1,
    `${it.product_name} ${it.size || ""}`,
    it.uom || "-",
    it.qty,
    Number(it.rate).toLocaleString("en-IN"),
    ((Number(it.qty)||0) * (Number(it.rate)||0)).toFixed(2)
  ]),
  
  styles:{
    fontSize:9,
    cellPadding:2,
    valign:"middle"
  },
  
  headStyles:{
    fillColor:[0,0,0],
    textColor:255,
    fontStyle:"bold",
    halign:"center"
  },
  
  columnStyles:{
  
    0:{ halign:"center", cellWidth:12 },   // #
  
    1:{ halign:"left",   cellWidth:85 },   // Item
  
    2:{ halign:"center", cellWidth:18 },   // UOM
  
    3:{ halign:"center", cellWidth:18 },   // Qty
  
    4:{ halign:"center",  cellWidth:28 },   // Rate
  
    5:{ halign:"center",  cellWidth:28 }    // Amount
  }
  
  });
  
  /* move cursor just below table */
  y = doc.lastAutoTable.finalY + 4;


/* ================= ITEMS TOTAL RIGHT ================= */

doc.setFont("helvetica","bold");
doc.setFontSize(11);

doc.text(
  `Items Total : Rs. ${total.toLocaleString("en-IN")}`,
  196,
  y,
  { align:"right" }
  );
y += 4;

/* ================= LINE ================= */

doc.line(left,y,right,y);

y += 4;


/* ================= CHARGES ROW ================= */

y += 4;   // add space before charges

doc.setFont("helvetica","bold");
doc.setFontSize(11);

doc.text(
  `Freight Charges : Rs. ${(Number(bill.freight)||0).toFixed(2)}`,
  left,
  y
);

doc.text(
  `Hamali Charges : Rs. ${(Number(bill.hamali)||0).toFixed(2)}`,
  90,
  y
);

doc.text(
  `Other Charges : Rs. ${(Number(bill.other)||0).toFixed(2)}`,
  150,
  y
);

y += 10;   // bigger gap before grand total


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

    y+=7;

    doc.setFont("helvetica","normal");

    const lines = doc.splitTextToSize(bill.remarks,170);
    doc.text(lines,left,y);

    y += lines.length*6 + 5;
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

  const safeCompany = bill.company
    .trim()
    .replace(/\s+/g,"_")
    .replace(/[^a-zA-Z0-9_]/g,"");

  doc.save(`${safeCompany}_${bill.billNo}.pdf`);
};


/* ================= PRINT ================= */
const printPDF = () => {

  const doc = generatePDF();

  const blob = doc.output("blob");
  const url = URL.createObjectURL(blob);

  const win = window.open(url);

  win.onload = () => {
    win.focus();
    win.print();
  };
};

/* ================= SAVE ================= */

/* ================= SAVE (CREATE + UPDATE) ================= */

const save = async (action = "download") => {

  if (saving) return;

  const err = validate();
  if (err) {
    return Swal.fire({
      icon: "warning",
      title: err
    });
  }

  try {
    setSaving(true);

    /* ================= API MODE ================= */

    const isEdit = !!id;

    const url = isEdit
      ? `https://api.mahayashada.org/shrivas/api/purchase/update/${id}`
      : `https://api.mahayashada.org/shrivas/api/purchase/create`;

    const method = isEdit ? "PUT" : "POST";

    /* ================= API CALL ================= */

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyName: bill.company,
        billNo: bill.billNo,
        vehicleNo: bill.vehicle,
        date: bill.date,
        freightCharges: Number(bill.freight) || 0,
        hamaliCharges: Number(bill.hamali) || 0,
        otherExpenses: Number(bill.other) || 0,
        remarks: bill.remarks,
        items: cart.map(i => ({
          product_id: i.product_id,
          quantity: Number(i.qty),
          rate: Number(i.rate)
        }))
      })
    });

    /* ================= RESPONSE SAFETY ================= */

    if (!res.ok) {
      throw new Error("Server error");
    }

    const text = await res.text();

    if (!text) {
      throw new Error("Empty response from server");
    }

    const data = JSON.parse(text);

    if (!data.success) {
      throw new Error(data.message || "Operation failed");
    }

    /* ================= PDF ACTION ================= */

    if (action === "download") downloadPDF();
    if (action === "print") printPDF();

    /* ================= SUCCESS ================= */

    await Swal.fire({
      icon: "success",
      title: isEdit
        ? "Purchase Updated Successfully"
        : "Purchase Saved Successfully",
      timer: 1500,
      showConfirmButton: false
    });

    /* ================= RESET / REDIRECT ================= */

    if (isEdit) {
      navigate("/purchase-list"); // 🔥 better UX
    } else {
      resetForm();
    }

  } catch (err) {

    console.error("Save error:", err);

    Swal.fire({
      icon: "error",
      title: err.message || "Save failed"
    });

  } finally {
    setSaving(false);
  }
};

const resetForm = () => {

  const today = new Date();
  const localDate = today.getFullYear() + "-" +
    String(today.getMonth()+1).padStart(2,"0") + "-" +
    String(today.getDate()).padStart(2,"0");

  setCart([]);

  setBill({
    billNo: generateBillNo(),
    company: "",
    vehicle: "",
    date: localDate, // ✅ FIXED
    freight: 0,
    hamali: 0,
    other: 0,
    remarks: ""
  });

};


/* ================= UI ================= */

return(
    <div className="purchase-page">
    
    {/* HEADER */}
    <div className="bill-header">

  <div className="shop">
    <h1>Shriwas Traders</h1>
    <p className="shop-address">
      GRXW+RG9, Bidkar Ward, Sindhi Colony,<br/>
      Hinganghat, Maharashtra – 442301
    </p>
    <p className="shop-mobile">Mobile: +91 9881737001, +91 9881737003</p>
  </div>

  <div className="bill-meta">
    <div><b>Bill No:</b> {bill.billNo}</div>
    <div><b>Date:</b> {formatDisplayDate(bill.date)}</div>
  </div>

</div>
    
    <h2 className="page-title">Purchase Bill</h2>
    
    
    {/* FORM */}
    <div className="grid">
    
    <div className="field company-field">

<label>Company Name</label>

<input
value={bill.company}
onChange={e=>setBill({...bill,company:e.target.value})}
onFocus={()=>setShowCompany(true)}
/>

{showCompany && companyResults.length > 0 && (

<div className="company-dropdown">

{companyResults.map((c,i)=>(
<div
key={i}
className="company-item"
onClick={()=>{
setBill({...bill,company:c.company_name});
setShowCompany(false);
}}
>
{c.company_name}
</div>
))}

</div>

)}

</div>
    
    <div className="field">
    <label>Vehicle No</label>
    <input
    value={bill.vehicle}
    onChange={e=>setBill({...bill,vehicle:e.target.value})}
    />
    </div>
    
    </div>
    
    
    {/* SEARCH */}
    {/* SEARCH */}
{/* ================= PRODUCT SEARCH ================= */}

<div className="searchBox">

<FaSearch className="searchIcon"/>

<input
  placeholder="Search product name or size..."
  value={search}
  onChange={(e)=>setSearch(e.target.value)}
/>

{search && (
<FaTimes
className="clearIcon"
onClick={()=>{
setSearch("");
setResults([]);
}}
/>
)}

{/* LOADING */}

{loading && (
<div className="dropdown">
Searching...
</div>
)}

{/* RESULTS */}

{!loading && results.length > 0 && (

<div className="dropdown">

{results.map(p => (

<div
key={p.product_id}
className="dropdown-item"
onClick={()=>addProduct(p)}
>

<div className="item-name">
{p.product_name} {p.size}
</div>

<div className="item-meta">
{p.brand} • {p.uom || "-"} • Stock: {p.available_count || 0}
</div>

</div>

))}

</div>

)}

</div>
    
   {/* TABLE */}
{/* ================= TABLE ================= */}

<div className="table">

{/* ================= HEADER ================= */}
<div className="thead">

  <div className="c">#</div>

  <div className="l">Item</div>

  <div className="c">UOM</div>

  <div className="c">Qty</div>

  <div className="c">Rate</div>

  <div className="r">Amount</div>

  <div className="c"></div>

</div>


{/* ================= ROWS ================= */}

{cart.map((item,i)=>{

const qty  = Number(item.qty)  || 0;
const rate = Number(item.rate) || 0;
const amount = qty * rate;

return(

<div className="trow" key={item.product_id}>

  {/* # */}
  <div className="c">
    {i+1}
  </div>

  {/* ITEM */}
  <div className="item l">
    {item.product_name} {item.size || ""}
  </div>

  {/* UOM */}
  <div className="c">
    {item.uom || "-"}
  </div>

  {/* QTY */}
  <div className="c">

  <input
  type="number"
  step="0.001"
  min="0"
  value={item.qty ?? ""}
  onChange={e =>
    updateItem(item.product_id,"qty",e.target.value)
  }
/>

  </div>

  {/* RATE */}
  <div className="c">

  <input
  type="number"
  step="0.01"
  min="0"
  value={item.rate ?? ""}
  onChange={e =>
    updateItem(item.product_id,"rate",e.target.value)
  }
/>

  </div>

  {/* AMOUNT */}
  <div className="amount r">
  ₹ {amount.toFixed(2)}
  </div>

  {/* DELETE */}
  <div className="c">

    <button
      className="remove-btn"
      onClick={()=>removeItem(item.product_id)}
    >
      ✕
    </button>

  </div>

</div>

);

})}


{/* ================= FOOT TOTAL ================= */}

<div className="tfoot">

  <div></div> {/* # */}

  <div></div> {/* Item */}

  <div></div> {/* UOM */}

  <div></div> {/* Qty */}

  <div className="r">
    Items Total
  </div>

  <div className="grand r">
  ₹ {(Number(total) || 0).toFixed(2)}
  </div>

  <div></div> {/* Delete */}

</div>

</div>
    
   {/* ================= CHARGES ================= */}

<div className="charges-row">

  {/* FREIGHT */}
  <div className="charge">
    <label>Freight Charges</label>
    <input
      type="text"
      inputMode="numeric"
      placeholder="0"
      value={bill.freight ?? ""}
      onChange={(e)=>{
        const val = e.target.value;

        // allow only digits
        if(!/^\d*$/.test(val)) return;

        setBill(prev=>({
          ...prev,
          freight: val
        }));
      }}
    />
  </div>


  {/* HAMALI */}
  <div className="charge">
    <label>Hamali Charges</label>
    <input
      type="text"
      inputMode="numeric"
      placeholder="0"
      value={bill.hamali ?? ""}
      onChange={(e)=>{
        const val = e.target.value;

        if(!/^\d*$/.test(val)) return;

        setBill(prev=>({
          ...prev,
          hamali: val
        }));
      }}
    />
  </div>


  {/* OTHER */}
  <div className="charge">
    <label>Other Expenses</label>
    <input
      type="text"
      inputMode="numeric"
      placeholder="0"
      value={bill.other ?? ""}
      onChange={(e)=>{
        const val = e.target.value;

        if(!/^\d*$/.test(val)) return;

        setBill(prev=>({
          ...prev,
          other: val
        }));
      }}
    />
  </div>


</div>

{/* TOTAL */}
<div className="total-row">
Grand Total : ₹ {(Number(grandTotal) || 0).toFixed(2)}
</div>
    
    <div className="field full">
    <label>Remarks</label>
    <textarea
    value={bill.remarks}
    onChange={e=>setBill({...bill,remarks:e.target.value})}
    />
    </div>
    
    
    {/* SAVE */}
    <div className="action-bar mt-4">

    <button
className="saveBtn"
onClick={()=>save("download")}
disabled={saving}
>
{saving
  ? "Saving..."
  : id
  ? "Update & Download"
  : "Save & Download"}
</button>

<button
className="printBtn"
onClick={()=>save("print")}
disabled={saving}
>
{id ? "Update & Print" : "Save & Print"}
</button>

</div>
    
    </div>
    );
}