import { useEffect,useState } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import Swal from "sweetalert2";
import "./TopCustomers.css";

export default function CustomersReport(){

const navigate = useNavigate();

const [rows,setRows] = useState([]);
const [loading,setLoading] = useState(false);

const [search,setSearch] = useState("");
const [from,setFrom] = useState("");
const [to,setTo] = useState("");

const [editing,setEditing] = useState(null);
const [form,setForm] = useState({ name:"", mobile:"", address:"" });
const [saving,setSaving] = useState(false);

const money = v => `₹ ${(Number(v)||0).toLocaleString("en-IN")}`;


/* ================= FETCH ================= */

const loadData = async(params={})=>{
    try{
      setLoading(true);
  
      const cleanParams = {
        ...params,
        search: params.search?.trim() || ""
      };
  
      const query = new URLSearchParams(cleanParams).toString();

const res = await fetch(
`https://api.mahayashada.org/shrivas/api/dashboard/details?type=customersReport&${query}`
);

const data = await res.json();

if(data.success){
setRows(data.rows || []);
}

}catch(err){
console.error(err);
}
finally{
setLoading(false);
}
};


/* ================= LOAD ================= */

useEffect(()=>{ loadData(); },[]);

useEffect(()=>{
const t = setTimeout(()=>{
    loadData({ 
        search, 
        fromDate: from, 
        toDate: to 
      });
},400);
return ()=>clearTimeout(t);
},[search,from,to]);


/* ================= EXPORT ================= */

const exportExcel = ()=>{
if(!rows.length) return;

const data = rows.map(r=>({
Name:r.customer_name,
Mobile:r.customer_mobile,
Address:r.address || "-",
Invoices:r.total_invoices,
Purchase:r.total_purchase,
Pending:r.total_pending,
LatestInvoice:r.latest_invoice
}));

const ws = XLSX.utils.json_to_sheet(data);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb,ws,"Customers");

const buffer = XLSX.write(wb,{ bookType:"xlsx", type:"array" });

saveAs(new Blob([buffer]),"Customers_Report.xlsx");
};


/* ================= OPEN EDIT ================= */

const openEdit = (r)=>{
console.log("Clicked row:", r);

if(!r.customer_id){
alert("customer_id missing");
return;
}

setEditing({
customer_id: r.customer_id,
customer_name: r.customer_name,
customer_mobile: r.customer_mobile,
address: r.address
});

setForm({
name: r.customer_name,
mobile: r.customer_mobile,
address: r.address || ""
});
};


/* ================= SAVE ================= */

const saveCustomer = async () => {

  if (!editing || !editing.customer_id) {
    Swal.fire("Error", "Invalid customer ID", "error");
    return;
  }

  if (!form.name || !form.mobile) {
    Swal.fire("Warning", "Name & Mobile required", "warning");
    return;
  }

  // ❌ No change detection
if (
  form.name === editing.customer_name &&
  form.mobile === editing.customer_mobile &&
  form.address === (editing.address || "")
) {
  Swal.fire("No Changes", "Nothing to update", "info");
  return;
}

  // ✅ Confirm before update
  const result = await Swal.fire({
    title: "Are you sure?",
    text: "Do you want to update this customer?",
    icon: "question",
    showCancelButton: true,
    confirmButtonColor: "#3085d6",
    cancelButtonColor: "#d33",
    confirmButtonText: "Yes, update it!"
  });

  if (!result.isConfirmed) return;

  

  try {
    setSaving(true);

    const res = await fetch(
      `https://api.mahayashada.org/shrivas/api/customers/update/${editing.customer_id}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          mobile: form.mobile.trim(),
          address: form.address.trim()
        })
      }
    );

    if (!res.ok) {
      throw new Error("Server error");
    }

    const data = await res.json();

    if (!data.success) throw new Error(data.message);

    // ✅ Update UI
    setRows(prev =>
      prev.map(r =>
        r.customer_id === editing.customer_id
          ? {
              ...r,
              customer_name: form.name,
              customer_mobile: form.mobile,
              address: form.address
            }
          : r
      )
    );

    // ✅ Success popup
    Swal.fire({
      title: "Updated!",
      text: "Customer updated successfully.",
      icon: "success",
      timer: 2000,
      showConfirmButton: false
    });

    setEditing(null);

  } catch (err) {
    console.error(err);

    Swal.fire({
      title: "Error",
      text: err.message,
      icon: "error"
    });

  } finally {
    setSaving(false);
  }
};


/* ================= UI ================= */

return(

<div className="cr-page">

<div className="cr-header">
<button className="cr-btn" onClick={()=>navigate(-1)}>← Back</button>
<h2 className="cr-title">All Customers</h2>
<button className="cr-btn cr-export" onClick={exportExcel}>Export Excel</button>
</div>

<div className="cr-filters">
<input
  type="text"
  placeholder="Search name or mobile..."
  value={search}
  onChange={(e)=>setSearch(e.target.value)}
/>

<div>
<label>From</label>
<input type="date" value={from} onChange={(e)=>setFrom(e.target.value)} />
</div>

<div>
<label>To</label>
<input type="date" value={to} onChange={(e)=>setTo(e.target.value)} />
</div>
</div>


<div className="cr-table-wrap">

<table className="cr-table">

<thead>
<tr>
<th>Customer</th>
<th>Mobile</th>
<th>Address</th>
<th>Latest</th>
<th>Invoices</th>
<th>Purchase</th>
<th>Pending</th>
<th>Action</th>
</tr>
</thead>

<tbody>

{loading ? (
<tr><td colSpan="8">Loading...</td></tr>
) : rows.length===0 ? (
<tr><td colSpan="8">No data</td></tr>
) : rows.map(r=>(

<tr key={r.customer_id}>
<td>{r.customer_name}</td>
<td>{r.customer_mobile}</td>
<td>{r.address || "-"}</td>

<td>
  {r.latest_invoice ? (
    <span
      className="invoice-link"
      onClick={() => navigate(`/invoice-view/${r.latest_invoice}`)}
    >
      {r.latest_invoice}
    </span>
  ) : "-"}
</td>

<td>{r.total_invoices}</td>
<td>{money(r.total_purchase)}</td>
<td>{money(r.total_pending)}</td>

<td>
<button onClick={()=>openEdit(r)}>Edit</button>
</td>

</tr>

))}

</tbody>

</table>

</div>


{/* MODAL */}
{editing && (
<div className="cr-modal">
<div className="cr-modal-box">

<h3>Edit Customer</h3>

<label>Name</label>
<input
value={form.name}
onChange={e=>setForm({...form,name:e.target.value})}
/>

<label>Mobile</label>
<input
value={form.mobile}
onChange={e=>setForm({...form,mobile:e.target.value})}
/>

<label>Address</label>
<textarea
value={form.address}
onChange={e=>setForm({...form,address:e.target.value})}
/>

<div className="cr-actions">

<button onClick={saveCustomer} disabled={saving}>
{saving ? "Saving..." : "Save"}
</button>

<button onClick={()=>setEditing(null)}>Cancel</button>

</div>

</div>
</div>
)}

</div>
);
}