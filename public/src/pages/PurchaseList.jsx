import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import "./PurchaseList.css";

export default function PurchaseList() {

  const [list, setList] = useState([]);
  const [grandTotal, setGrandTotal] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const navigate = useNavigate();

  /* ================= DEBOUNCE ================= */
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  /* ================= FETCH ================= */
  useEffect(() => {

    const controller = new AbortController();

    const fetchBills = async () => {
      try {
        setLoading(true);
        setError(null);

        const query = new URLSearchParams({
          q: debouncedSearch,
          from: fromDate,
          to: toDate
        });

        const res = await fetch(
          `https://api.mahayashada.org/shrivas/api/purchase/list?${query.toString()}`,
          { signal: controller.signal }
        );

        if (!res.ok) throw new Error("Server error");

        const data = await res.json();

        if (data?.success) {
          setList(data.bills || []);
          setGrandTotal(Number(data.grandTotal || 0));
        } else {
          setList([]);
          setGrandTotal(0);
        }

      } catch (err) {
        if (err.name !== "AbortError") {
          console.error(err);
          setError("Failed to load purchase bills");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchBills();

    return () => controller.abort();

  }, [debouncedSearch, fromDate, toDate]);

  /* ================= FORMAT ================= */
  const formatDate = (date) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-GB");
  };

  const formatAmount = (val) => {
    return Number(val || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  /* ================= MEMO COUNT ================= */
  const hasData = useMemo(() => list.length > 0, [list]);

  /* ================= UI ================= */
  return (
    <div className="pl-page">

<button
className="tnc-btn tnc-back"
onClick={()=>navigate(-1)}
>
← Back
</button>


      <h1 className="pl-title">
        Purchase Bills
        {loading && <span className="pl-mini-loader"> Updating...</span>}
      </h1>

      {error && <div className="pl-msg error">{error}</div>}

      {/* ================= FILTER ================= */}
      <div className="pl-filter">

        <div className="pl-search-wrap">
          <span className="pl-search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search bill no / company name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="pl-date-wrap">
          <label>From</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </div>

        <div className="pl-date-wrap">
          <label>To</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>

      </div>

      {/* ================= TABLE ================= */}
      <div className="pl-table-wrapper">

        <table className="pl-table">

          <thead>
          <tr>
  <th>#</th>
  <th>Bill No</th>
  <th>Company Name</th>
  <th>Date</th>
  <th>Vehicle</th>
  <th className="text-right">Total Amount</th>
  <th className="text-center">Action</th>
</tr>
          </thead>

          <tbody>

            {!hasData ? (
              <tr>
                <td colSpan="6" className="pl-empty">
                  {loading ? "Loading..." : "No matching purchase bills"}
                </td>
              </tr>
            ) : (

              list.map((b, i) => (
                <tr key={b.purchase_id || i}>

                <td>{i + 1}</td>
              
                {/* VIEW */}
                <td
                  className="pl-link"
                  onClick={() => navigate(`/purchase-view/${b.purchase_id}`)}
                >
                  {b.bill_no}
                </td>
              
                <td>{b.company_name || "-"}</td>
                <td>{formatDate(b.bill_date)}</td>
                <td>{b.vehicle_no || "-"}</td>
              
                <td className="text-right">
                  {formatAmount(b.total_amount)}
                </td>
              
                {/* ✅ ACTION COLUMN */}
                <td className="text-center">
              
                  <button
                    className="pl-btn view"
                    onClick={() => navigate(`/purchase-view/${b.purchase_id}`)}
                  >
                    View
                  </button>
              
                  <button
                    className="pl-btn edit"
                    onClick={() => navigate(`/purchase/edit/${b.purchase_id}`)}
                  >
                    Edit
                  </button>
              
                </td>
              
              </tr>
              ))

            )}

          </tbody>

          {/* ================= FOOTER ================= */}
          {hasData && (
            <tfoot>
              <tr className="pl-footer">
                <td colSpan="5" className="text-right">
                  <strong>Total:</strong>
                </td>
                <td className="text-right">
                  <strong>{formatAmount(grandTotal)}</strong>
                </td>
              </tr>
            </tfoot>
          )}

        </table>

      </div>

    </div>
  );
}