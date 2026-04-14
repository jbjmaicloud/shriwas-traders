import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import { useLocation } from "react-router-dom";

import "./AllInvoices.css";

export default function AllInvoices() {

  const navigate = useNavigate();
  const location = useLocation(); // ✅ FIRST declare

  /* ================= URL PARAMS ================= */
  const params = new URLSearchParams(location.search);

  const [search,setSearch] = useState(params.get("search") || "");
  const [debouncedSearch,setDebouncedSearch] = useState(params.get("search") || "");
  const [fromDate,setFromDate] = useState(params.get("fromDate") || "");
  const [toDate,setToDate] = useState(params.get("toDate") || "");

  const [list,setList] = useState([]);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState(null);

 /* ================= DEBOUNCE ================= */
 useEffect(()=>{
  const timer = setTimeout(()=>{
    setDebouncedSearch(search);
  },400);

  return ()=> clearTimeout(timer);
},[search]);

/* ================= URL SYNC ================= */
useEffect(() => {

  const params = new URLSearchParams();

  if(search) params.set("search", search);
  if(fromDate) params.set("fromDate", fromDate);
  if(toDate) params.set("toDate", toDate);

  navigate(`?${params.toString()}`, { replace:true });

}, [search, fromDate, toDate]);

/* ================= FETCH ================= */
useEffect(()=>{
  const controller = new AbortController();

  const fetchInvoices = async ()=>{
    try{
      setLoading(true);

      const res = await fetch(
        `https://api.mahayashada.org/shrivas/api/invoice/recent?search=${debouncedSearch}&fromDate=${fromDate}&toDate=${toDate}`,
        { signal: controller.signal }
      );

      const data = await res.json();

      if(data?.success){
        setList(data.invoices);
      }else{
        setList([]);
      }

    }catch(err){
      if(err.name !== "AbortError"){
        setError("Failed to load invoices");
      }
    }
    finally{
      setLoading(false);
    }
  };

  fetchInvoices();

  return ()=> controller.abort();

},[debouncedSearch,fromDate,toDate]);

  /* ================= FORMAT DATE ================= */
  const formatDate = (date)=>{
    if(!date) return "-";
    return new Date(date).toLocaleDateString("en-GB");
  };

  /* ================= TOTAL ================= */
  const totals = list.reduce((acc,row)=>{
    acc.net += Number(row.net_amount || 0);
    acc.paid += Number(row.amount_paid || 0);
    acc.pending += Number(row.pending_amount || 0);
    return acc;
  },{ net:0, paid:0, pending:0 });

  const showTotals = search || fromDate || toDate;

  /* ================= EXPORT EXCEL ================= */
  const exportExcel = ()=>{

    if(!list.length) return;

    const data = list.map((r,i)=>({
      No: i+1,
      Invoice: r.invoice_no,
      Name: r.customer_name,
      Mobile: r.customer_mobile,
      Date: formatDate(r.invoice_date),
      Net: r.net_amount,
      Paid: r.amount_paid,
      Pending: r.pending_amount
    }));

    // 🔥 ADD TOTAL ROW IN EXCEL
    data.push({
      No: "",
      Invoice: "",
      Name: "TOTAL",
      Mobile: "",
      Date: "",
      Net: totals.net,
      Paid: totals.paid,
      Pending: totals.pending
    });

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(wb, ws, "Invoices");

    const buffer = XLSX.write(wb,{bookType:"xlsx",type:"array"});
    saveAs(new Blob([buffer]),"Invoices.xlsx");
  };

  return(
    <div className="ai-page">

      <button
        className="tnc-btn tnc-back"
        onClick={()=>navigate(-1)}
      >
        ← Back
      </button>

      {/* HEADER */}
      <div className="ai-header">

<h1 className="ai-title">
  All Invoices
</h1>

<button className="ai-export-btn">
  Export Excel
</button>

</div>

      {error && <div className="ai-msg error">{error}</div>}

      {/* FILTER */}
      <div className="ai-filter">

        <div className="ai-search-wrap">
          <span className="ai-search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search customer / invoice / mobile..."
            value={search}
            onChange={e=>setSearch(e.target.value)}
          />
        </div>

        <div className="ai-date-wrap">
          <label>From</label>
          <input
            type="date"
            value={fromDate}
            onChange={e=>setFromDate(e.target.value)}
          />
        </div>

        <div className="ai-date-wrap">
          <label>To</label>
          <input
            type="date"
            value={toDate}
            onChange={e=>setToDate(e.target.value)}
          />
        </div>

      </div>

      {/* TABLE */}
      <div className="ai-table-wrapper">

        <table className="ai-table">

          <thead>
            <tr>
              <th>#</th>
              <th>Invoice No</th>
              <th>Name</th>
              <th>Mobile</th>
              <th>Invoice Date</th>
              <th>Net Amount</th>
              <th>Paid Amount</th>
              <th>Pending Amount</th>
            </tr>
          </thead>

          <tbody>

          {list.length === 0 ? (
            <tr>
              <td colSpan="8" className="ai-empty">
                No matching invoices
              </td>
            </tr>
          ) : (

            list.map((inv,i)=>{

              const invoiceNo = String(inv.invoice_no || "").trim();

              return(
                <tr
                  key={invoiceNo || i}
                  className={inv.is_cancelled === 1 ? "ai-row-cancelled" : ""}
                >

                  <td>{i+1}</td>

                  <td
                    className="ai-link"
                    onClick={() => navigate(`/invoice-view/${invoiceNo}?search=${search}&fromDate=${fromDate}&toDate=${toDate}`)}
                  >
                    {invoiceNo}

                    {inv.is_cancelled === 1 && (
                      <span className="ai-cancel-badge">
                        CANCELLED
                      </span>
                    )}
                  </td>

                  <td>{inv.customer_name || "-"}</td>
                  <td>{inv.customer_mobile || "-"}</td>
                  <td>{formatDate(inv.invoice_date)}</td>

                  <td className="ai-amount">
                    ₹ {Number(inv.net_amount||0).toLocaleString("en-IN")}
                  </td>

                  <td className="ai-amount paid">
                    ₹ {Number(inv.amount_paid||0).toLocaleString("en-IN")}
                  </td>

                  <td className="ai-amount pending">
                    ₹ {Number(inv.pending_amount||0).toLocaleString("en-IN")}
                  </td>

                </tr>
              );
            })

          )}

          </tbody>

          {/* ✅ TOTAL ROW ONLY WHEN FILTER */}
          {showTotals && (
            <tfoot>
              <tr className="ai-total-row">

                <td colSpan="5"><strong>Total</strong></td>

                <td className="ai-amount">
                  <strong>Net: {totals.net.toLocaleString("en-IN")}</strong>
                </td>

                <td className="ai-amount paid">
                  <strong>Paid: {totals.paid.toLocaleString("en-IN")}</strong>
                </td>

                <td className="ai-amount pending">
                  <strong>Pending: {totals.pending.toLocaleString("en-IN")}</strong>
                </td>

              </tr>
            </tfoot>
          )}

        </table>

      </div>

    </div>
  );
}