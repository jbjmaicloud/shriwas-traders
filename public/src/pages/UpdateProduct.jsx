import {useEffect,useState,useMemo} from "react";
import Swal from "sweetalert2";
import "./UpdateProduct.css";

export default function UpdateProduct(){

const [list,setList]=useState([]);
const [edit,setEdit]=useState(null);
const [search,setSearch]=useState("");
const [loading,setLoading]=useState(false);


/* ================= FETCH ================= */

const load = async()=>{
 try{
  setLoading(true);
  const res = await fetch("https://api.mahayashada.org/shrivas/api/products");
  const data = await res.json();
  setList(data || []);
 }
 catch{
  Swal.fire("Failed to load products");
 }
 finally{
  setLoading(false);
 }
};

useEffect(()=>{ load(); },[]);


/* ================= FILTER ================= */

const filtered = useMemo(()=>{
 return list.filter(p =>
  `${p.product_name} ${p.brand} ${p.size}`
  .toLowerCase()
  .includes(search.toLowerCase())
 );
},[list,search]);


/* ================= UPDATE ================= */

const update = async()=>{
 try{
  const res = await fetch(
   `https://api.mahayashada.org/shrivas/api/products/update/${edit.product_id}`,
   {
    method:"PUT",
    headers:{ "Content-Type":"application/json" },
    body:JSON.stringify(edit)
   }
  );

  const j = await res.json();
  if(!j.success) throw new Error();

  Swal.fire({
   icon:"success",
   title:"Updated successfully",
   timer:1200,
   showConfirmButton:false
  });

  setEdit(null);
  load();

 }catch{
  Swal.fire("Update failed");
 }
};


/* ================= DELETE ================= */

const remove = async(product_id)=>{

 const confirm = await Swal.fire({
  title:"Delete Product?",
  text:"This action cannot be undone.",
  icon:"warning",
  showCancelButton:true,
  confirmButtonText:"Yes, Delete",
  cancelButtonText:"Cancel"
 });

 if(!confirm.isConfirmed) return;

 try{
  const res = await fetch(
   `https://api.mahayashada.org/shrivas/api/products/delete/${product_id}`,
   { method:"DELETE" }
  );

  const j = await res.json();
  if(!j.success) throw new Error();

  Swal.fire({
   icon:"success",
   title:"Deleted",
   timer:1200,
   showConfirmButton:false
  });

  load();

 }catch{
  Swal.fire("Delete failed");
 }

};
const goBack = () => window.history.back();

/* ================= UI ================= */

return(
<div className="pm-page">
<button className="back-btn" onClick={goBack}>
 ← Back
</button>

<h2 className="pm-title">Manage Products</h2>

<input
className="pm-search"
placeholder="Search product, brand or size..."
value={search}
onChange={e=>setSearch(e.target.value)}
/>


<div className="pm-table">

<div className="pm-head">
<span>#</span>
<span>Name</span>
<span>Brand</span>
<span>Size</span>
<span>Selling Price</span>
<span>Purchase Price</span>
<span>Stock</span>
<span>Actions</span>
</div>

{loading && <div className="pm-msg">Loading...</div>}

{!loading && filtered.length===0 &&
<div className="pm-msg">No products found</div>
}

{filtered.map((p,i)=>(
<div className="pm-row" key={p.product_id}>

<span data-label="#"> {i+1} </span>
<span data-label="Name"> {p.product_name} </span>
<span data-label="Brand"> {p.brand} </span>
<span data-label="Size"> {p.size} </span>
<span data-label="Price"> ₹{p.price} </span>
<span data-label="Retail"> ₹{p.retail_price} </span>
<span data-label="Stock"> {p.available_count} </span>

<span className="pm-actions-btn">

<button
className="pm-edit"
onClick={()=>setEdit({...p})}
>
Edit
</button>

<button
className="pm-delete"
onClick={()=>remove(p.product_id)}
>
Delete
</button>

</span>

</div>
))}

</div>


{/* MODAL */}

{edit && (
<div className="pm-modal">
<div className="pm-box">

<h3>Edit Product</h3>

<label>Product Name</label>
<input
value={edit.product_name}
onChange={e=>setEdit({...edit,product_name:e.target.value})}
/>

<label>Brand</label>
<input
value={edit.brand}
onChange={e=>setEdit({...edit,brand:e.target.value})}
/>

<label>Size</label>
<input
value={edit.size}
onChange={e=>setEdit({...edit,size:e.target.value})}
/>

<label>
Selling Price</label>
<input
type="number"
value={edit.price}
onChange={e=>setEdit({...edit,price:e.target.value})}
/>

<label>Purchase Price</label>
<input
type="number"
value={edit.retail_price || ""}
onChange={e=>setEdit({...edit,retail_price:e.target.value})}
/>
<div className="pm-actions">
<button onClick={()=>setEdit(null)}>Cancel</button>
<button className="save" onClick={update}>Save</button>
</div>

</div>
</div>
)}

</div>
);
}