import { useState } from "react";
import Swal from "sweetalert2";
import "./AddProduct.css";

export default function AddProduct(){

const [loading,setLoading]=useState(false);

const initialForm = {
 product_name:"",
 brand:"",
 size:"",
 price:"",
 retail_price:"",
 uom:"",
 description:""
};

const [form,setForm]=useState(initialForm);


/* ================= CHANGE HANDLER ================= */
const change=(e)=>{
 const {name,value}=e.target;
 setForm(prev=>({...prev,[name]:value}));
};


/* ================= VALIDATION ================= */
const validate=()=>{
 if(!form.product_name.trim()) return "Enter product name";
 if(!form.brand.trim()) return "Enter brand";
 if(!form.size.trim()) return "Enter size";
 if(form.price && form.price<0) return "Invalid price";
 if(form.retail_price && form.retail_price<0) return "Invalid retail price";
 return null;
};


/* ================= SAVE ================= */
const save = async ()=>{

    if(loading) return;
   
    const err = validate();
    if(err)
     return Swal.fire({icon:"warning",text:err});
   
    try{
     setLoading(true);
   
     const payload = {
      ...form,
      product_name:form.product_name.trim().toUpperCase(),
      brand:form.brand.trim().toUpperCase(),
      size:form.size.trim().toUpperCase(),
      uom:form.uom.trim(),
      description:form.description.trim()
     };
   
     const res = await fetch(
      "https://api.mahayashada.org/shrivas/api/products/create",
      {
       method:"POST",
       headers:{ "Content-Type":"application/json" },
       body:JSON.stringify(payload)
      });
   
     const json = await res.json();
   
     if(!json.success){
      return Swal.fire({
       icon:"warning",
       title:"Product Exists",
       text:json.message
      });
     }
   
     Swal.fire({
      icon:"success",
      title:"Product Created",
      timer:1500,
      showConfirmButton:false
     });
   
     setForm(initialForm);
   
    }catch(err){
     Swal.fire({
      icon:"error",
      text:err.message || "Server error"
     });
    }
    finally{
     setLoading(false);
    }
   };

const goBack = () => window.history.back();

/* ================= UI ================= */

return(
    <div className="pf-page">
    
    <button className="back-btn" onClick={goBack}>
     ← Back
    </button>
    
    <h2 className="pf-title">Add New Product</h2>
    
    <div className="pf-form">
    
      {/* PRODUCT NAME */}
      <div className="pf-field">
        <label>Product Name *</label>
        <input
          name="product_name"
          value={form.product_name}
          onChange={change}
          placeholder="Enter product name"
        />
      </div>
    
      {/* BRAND */}
      <div className="pf-field">
        <label>Brand *</label>
        <input
          name="brand"
          value={form.brand}
          onChange={change}
          placeholder="Enter brand name"
        />
      </div>
    
      {/* SIZE */}
      <div className="pf-field">
        <label>Size *</label>
        <input
          name="size"
          value={form.size}
          onChange={change}
          placeholder="Enter size (e.g. 50KG)"
        />
      </div>
    
     {/* PRICE */}
<div className="pf-field">
  <label> Selling Price (₹) </label>
  <input
    name="price"
    type="text"
    inputMode="numeric"
    value={form.price}
    onChange={(e)=>{
      const value = e.target.value.replace(/[^0-9.]/g,"");
      change({target:{name:"price",value}});
    }}
    placeholder="Enter Selling Price"
  />
</div>

{/* RETAIL PRICE */}
<div className="pf-field">
  <label> Purchase Price (₹)   </label>
  <input
    name="retail_price"
    type="text"
    inputMode="numeric"
    value={form.retail_price}
    onChange={(e)=>{
      const value = e.target.value.replace(/[^0-9.]/g,"");
      change({target:{name:"retail_price",value}});
    }}
    placeholder="Enter Purchase Price"
  />
</div>
    
      {/* UNIT */}
      <div className="pf-field">
        <label>Unit of Measurement</label>
        <input
          name="uom"
          value={form.uom}
          onChange={change}
          placeholder="KG, PCS, BOX..."
        />
      </div>
    
      {/* DESCRIPTION */}
      <div className="pf-field">
        <label>Description</label>
        <textarea
          name="description"
          value={form.description}
          onChange={change}
          placeholder="Optional product description"
        />
      </div>
    
    </div>
    
    <button className="pf-save" onClick={save} disabled={loading}>
      {loading ? "Saving..." : "Save Product"}
    </button>

    <p className="pf-note">
  Note: Stock is added only when a purchase bill is created. 
  Adding a product here will not increase inventory.
</p>
    
    </div>
    );
}