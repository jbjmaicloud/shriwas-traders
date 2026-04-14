import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import "./DashboardDetails.css";

export default function DashboardDetails(){

  const { type } = useParams();
  const navigate = useNavigate();

  const [rows,setRows] = useState([]);
  const [loading,setLoading] = useState(true);

  /* ================= FETCH DATA ================= */
  useEffect(()=>{
    fetch(`https://api.mahayashada.org/shrivas/api/dashboard/details?type=${type}`)
      .then(res=>res.json())
      .then(data=>{
        if(data.success)
          setRows(data.rows || []);
      })
      .catch(()=>setRows([]))
      .finally(()=>setLoading(false));
  },[type]);


  /* ================= COLUMN ORDER ================= */
/* ================= COLUMN ORDER ================= */
const columns = useMemo(()=>{

  if(rows.length===0) return [];

  const keys = Object.keys(rows[0]);

  return [
    "invoice_no",
    "customer_name",
    ...keys.filter(k =>
      k !== "invoice_no" &&
      k !== "customer_name" &&
      k !== "loading_charges" &&
      k !== "unloading_charges" &&
      k !== "other_expenses"
    )
  ];

},[rows]);


  /* ================= TOTALS ================= */
 /* ================= TOTALS ================= */
const totals = useMemo(()=>{

  const t = {};

  columns.forEach(col=>{

    // Skip total_charges (string format)
    if(col === "total_charges"){
      t[col] = "";
      return;
    }

    const sum = rows.reduce((acc,row)=>{
      const v = row[col];
      return !isNaN(v) && v !== null ? acc + Number(v) : acc;
    },0);

    if(sum>0) t[col]=sum;

  });

  return t;

},[rows,columns]);


  /* ================= EXPORT EXCEL ================= */
  const exportExcel = () => {

    if(rows.length===0)
      return alert("No data to export");

    const orderedRows = rows.map(r=>{
      const obj={};

      columns.forEach(col=>{
        if(col==="total_charges"){
          obj[col] =
            `${Number(r.loading_charges||0)} + ${Number(r.unloading_charges||0)} + ${Number(r.other_expenses||0)}`;
        }else{
          obj[col] = r[col] ?? "";
        }
      });

      return obj;
    });

    /* ADD TOTAL ROW */
    const totalRow={};
    columns.forEach((col,i)=>{
      totalRow[col] =
        i===0
          ? "TOTAL"
          : totals[col] ?? "";
    });

    orderedRows.push(totalRow);

    const ws = XLSX.utils.json_to_sheet(orderedRows);
    const wb = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(wb,ws,"Report");

    const buffer = XLSX.write(wb,{
      bookType:"xlsx",
      type:"array"
    });

    saveAs(
      new Blob([buffer],{
        type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      }),
      `${type}_report.xlsx`
    );
  };


  /* ================= LOADING ================= */
  if(loading)
    return <div className="dashdet-loading">Loading data...</div>;


  /* ================= TITLE ================= */
  const titleText =
    type
      .replace(/([A-Z])/g," $1")
      .replace(/^./,c=>c.toUpperCase())
      .toUpperCase();


  /* ================= UI ================= */
  return(
  <div className="dashdet-page">

    <div className="dashdet-header">

      <button
        className="dashdet-back"
        onClick={()=>navigate(-1)}
      >
        ← Back
      </button>

      <h2 className="dashdet-title">
        {titleText}
      </h2>

      <button
        className="dashdet-export"
        onClick={exportExcel}
      >
        Export Excel
      </button>

    </div>


    <div className="dashdet-table-wrap">

      <table className="dashdet-table">

        <thead>
          <tr>
            {columns.map((col,i)=>(
              <th key={i}>
                {col.replaceAll("_"," ").toUpperCase()}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>

        {rows.length===0 ? (

          <tr>
            <td colSpan={columns.length} className="dashdet-empty">
              No data found
            </td>
          </tr>

        ):(

          <>
          {rows.map((row,i)=>(
            <tr key={i}>
              {columns.map((col,j)=>{

                let value;

                if(col==="total_charges"){
                  const l = Number(row.loading_charges||0);
                  const u = Number(row.unloading_charges||0);
                  const o = Number(row.other_expenses||0);
                  value = `${l} + ${u} + ${o}`;
                }
                else{
                  value = row[col] ?? "-";
                }

                return(
                  <td key={j}>
                    {value}
                  </td>
                );
              })}
            </tr>
          ))}

          {/* TOTAL ROW */}
          <tr className="dashdet-total-row">
            {columns.map((col,i)=>(
              <td key={i}>
                {i===0
                  ? "TOTAL"
                  : totals[col] ?? ""}
              </td>
            ))}
          </tr>
          </>
        )}

        </tbody>

      </table>

    </div>

  </div>
  );
}