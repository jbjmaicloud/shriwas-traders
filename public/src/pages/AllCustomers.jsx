import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import "./AllCustomers.css";

export default function AllCustomers(){

  const navigate = useNavigate();

  const [rows,setRows] = useState([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState(null);

  const [editing,setEditing] = useState(null);
  const [form,setForm] = useState({
    name:"",
    mobile:"",
    address:""
  });

  const [saving,setSaving] = useState(false);

  /* ================= FETCH ================= */
  useEffect(()=>{

    const load = async()=>{
      try{
        const res = await fetch(
          "https://api.mahayashada.org/shrivas/api/dashboard/details?type=allCustomers"
        );

        if(!res.ok) throw new Error("Server error");

        const data = await res.json();

        if(data.success)
          setRows(data.rows || []);
        else
          throw new Error("Invalid response");

      }catch(err){
        console.error(err);
        setError("Failed to load customers");
      }
      finally{
        setLoading(false);
      }
    };

    load();

  },[]);

  /* ================= EXPORT ================= */
  const exportExcel = ()=>{

    if(!rows.length)
      return alert("No data to export");

    const data = rows.map(r=>({
      Customer: r.customer_name,
      Mobile: r.customer_mobile,
      Address: r.address || "-",
      LatestInvoice: r.latest_invoice || "-",
      Orders: r.total_orders
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,ws,"Customers");

    const buffer = XLSX.write(wb,{ bookType:"xlsx", type:"array" });

    saveAs(
      new Blob([buffer],{
        type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      }),
      "All_Customers.xlsx"
    );
  };

  /* ================= OPEN EDIT ================= */
  const openEdit = (r)=>{
    setEditing(r);
    setForm({
      name: r.customer_name,
      mobile: r.customer_mobile,
      address: r.address || ""
    });
  };

  /* ================= SAVE ================= */
  const saveCustomer = async()=>{

    if(!form.name || !form.mobile){
      alert("Name & Mobile required");
      return;
    }

    try{
      setSaving(true);

      const res = await fetch(
        `/api/customer/update/${editing.customer_id}`,
        {
          method:"PUT",
          headers:{ "Content-Type":"application/json" },
          body: JSON.stringify({
            name: form.name,
            mobile: form.mobile,
            address: form.address
          })
        }
      );

      const data = await res.json();

      if(!data.success)
        throw new Error(data.message || "Update failed");

      /* ✅ update UI instantly */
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

      alert("Customer updated successfully");

      setEditing(null);

    }catch(err){
      console.error(err);
      alert(err.message);
    }
    finally{
      setSaving(false);
    }
  };

  /* ================= STATES ================= */

  if(loading)
    return <div className="ac-load">Loading customers...</div>;

  if(error)
    return <div className="ac-load">{error}</div>;

  /* ================= UI ================= */
  return(
  <div className="ac-page">

    <div className="ac-header">

      <button className="ac-btn ac-back" onClick={()=>navigate(-1)}>
        ← Back
      </button>

      <h2 className="ac-title">All Customers</h2>

      <button className="ac-btn ac-export" onClick={exportExcel}>
        Export Excel
      </button>

    </div>

    <div className="ac-table-wrap">

      <table className="ac-table">

        <thead>
          <tr>
            <th className="ac-left">Customer Name</th>
            <th>Mobile</th>
            <th className="ac-left">Address</th>
            <th>Latest Invoice</th>
            <th>Total Orders</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>

        {rows.length===0 ? (
          <tr>
            <td colSpan="6" className="ac-empty">
              No customers found
            </td>
          </tr>
        ):(
          rows.map((r,i)=>(
            <tr key={i}>
              <td className="ac-left">{r.customer_name}</td>
              <td>{r.customer_mobile}</td>
              <td className="ac-left ac-address">
                {r.address || "-"}
              </td>

              <td
                className="tc-link"
                onClick={()=>navigate(`/invoice-view/${r.latest_invoice}`)}
              >
                {r.latest_invoice}
              </td>

              <td>{r.total_orders || 0}</td>

              <td>
                <button
                  className="ac-edit"
                  onClick={()=>openEdit(r)}
                >
                  Edit
                </button>
              </td>
            </tr>
          ))
        )}

        </tbody>

      </table>

    </div>

    {/* ================= EDIT MODAL ================= */}
    {editing && (
      <div className="ac-modal">

        <div className="ac-modal-box">

          <h3>Edit Customer</h3>

          <input
            type="text"
            placeholder="Name"
            value={form.name}
            onChange={e=>setForm({...form,name:e.target.value})}
          />

          <input
            type="text"
            placeholder="Mobile"
            value={form.mobile}
            onChange={e=>setForm({...form,mobile:e.target.value})}
          />

          <textarea
            placeholder="Address"
            value={form.address}
            onChange={e=>setForm({...form,address:e.target.value})}
          />

          <div className="ac-modal-actions">

            <button
              onClick={saveCustomer}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save"}
            </button>

            <button onClick={()=>setEditing(null)}>
              Cancel
            </button>

          </div>

        </div>

      </div>
    )}

  </div>
  );
}