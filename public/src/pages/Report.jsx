import { useState,useEffect } from "react";
import html2pdf from "html2pdf.js";
import ViewInvoice from "./ViewInvoice";
import "./Report.css";
import "./ViewInvoice.css";

export default function Report(){

  const [query,setQuery] = useState("");
  const [suggestions,setSuggestions] = useState([]);
  const [showDrop,setShowDrop] = useState(false);

  const [data,setData] = useState(null);
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(false);



  /* ================= SEARCH SUGGESTIONS ================= */
  useEffect(()=>{

    if(query.length<2){
      setSuggestions([]);
      return;
    }

    const delay=setTimeout(async()=>{

      try{
        const res=await fetch(
          `https://api.mahayashada.org/shrivas/api/invoice/search/${query}`
        );

        const json=await res.json();

        if(json.success)
          setSuggestions(json.results);
      }
      catch(err){
        console.error(err);
      }

    },300); // debounce

    return()=>clearTimeout(delay);

  },[query]);



  /* ================= FETCH SELECTED INVOICE ================= */
  const fetchInvoice = async(value)=>{

    const id=value.replace("INV-","");

    setLoading(true);
    setError("");
    setSuggestions([]);
    setShowDrop(false);

    try{
      const res = await fetch(
        `https://api.mahayashada.org/shrivas/api/invoice/${id}`
      );

      const result = await res.json();

      if(result.success)
        setData(result);
      else
        setError("Invoice not found");

    }catch{
      setError("Server error");
    }
    finally{
      setLoading(false);
    }
  };



  /* ================= DOWNLOAD PDF ================= */
  const downloadInvoice=()=>{

    if(!data) return;

    const element=document.getElementById("invoice-pdf");

    html2pdf()
      .set({
        margin:10,
        filename:`Invoice_${data.invoice.invoice_no}.pdf`,
        html2canvas:{ scale:2 },
        jsPDF:{ unit:"mm",format:"a4" }
      })
      .from(element)
      .save();
  };



  /* ================= UI ================= */
  return(
  <div className="report-page">

    <div className="report-title">
      <h2>Invoice Report Center</h2>
      <p>Search invoice by ID, Name or Mobile</p>
    </div>


    {/* SEARCH */}
    <div className="report-search-card">

      <div className="report-search-box">

        <div className="report-input-wrap">

          <span className="report-search-icon">🔎</span>

          <input
            value={query}
            placeholder="Search invoice / name / mobile"
            onChange={e=>{
              setQuery(e.target.value);
              setShowDrop(true);
            }}
          />

          {/* DROPDOWN */}
          {showDrop && suggestions.length>0 &&(
            <div className="report-dropdown">

              {suggestions.map((s,i)=>(
                <div
                  key={i}
                  className="report-item"
                  onClick={()=>fetchInvoice(s.invoice_no)}
                >
                  <strong>{s.customer_name}</strong>
                  <span>{s.customer_mobile}</span>
                  <small>{s.invoice_no}</small>
                </div>
              ))}

            </div>
          )}

        </div>

        <button onClick={()=>fetchInvoice(query)}>
          Search
        </button>

      </div>

      {error && <div className="report-error">{error}</div>}

    </div>



    {loading && <p className="report-msg">Loading invoice...</p>}



    {/* INVOICE VIEW */}
    {data &&(
  <>
    <div id="invoice-pdf">
      <ViewInvoice
        key={data.invoice.invoice_no}
        data={data}
      />
    </div>

  


      </>
    )}

  </div>
  );
}
