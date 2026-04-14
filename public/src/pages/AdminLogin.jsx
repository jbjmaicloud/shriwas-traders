import { useState } from "react";
import Swal from "sweetalert2";
import "./AdminLogin.css";
import { useNavigate } from "react-router-dom";

export default function AdminLogin({ visible, close, setAdmin }) {

  const navigate = useNavigate();

  const [username,setUsername] = useState("");
  const [password,setPassword] = useState("");
  const [loading,setLoading] = useState(false);

  const [errorMsg,setErrorMsg] = useState("");
  const [debugError,setDebugError] = useState("");

  /* ================= LOGIN ================= */

  const login = async () => {

    if(loading) return;

    /* VALIDATION */

    if(!username.trim() || !password.trim()){
      setErrorMsg("Please enter username and password");
      return;
    }

    setErrorMsg("");
    setDebugError("");
    setLoading(true);

    try{

      const res = await fetch(
        "https://api.mahayashada.org/shrivas/api/admin/login",
        {
          method:"POST",
          headers:{
            "Content-Type":"application/json"
          },
          body:JSON.stringify({
            username:username.trim(),
            password:password
          })
        }
      );

      /* HANDLE SERVER ERROR */

      if(!res.ok){

        const text = await res.text();

        throw new Error(
          `Server Error ${res.status} : ${text}`
        );
      }

      /* PARSE RESPONSE */

      let data;

      try{
        data = await res.json();
      }catch{
        throw new Error("Invalid JSON response from server");
      }

      /* LOGIN SUCCESS */

      if(data.success){

        localStorage.setItem("isAdmin","true");

        setAdmin(true);

        close();

        await Swal.fire({
          icon:"success",
          title:"Welcome Admin",
          text:"Login successful",
          timer:1200,
          showConfirmButton:false
        });

        navigate("/admin-dashboard");

      }else{

        setErrorMsg(
          data?.message || "Invalid username or password"
        );

      }

    }catch(err){

      console.error("Login Error:",err);

      const errorDetails =
        err?.message ||
        JSON.stringify(err) ||
        "Unknown error";

      setErrorMsg("Login failed");

      setDebugError(errorDetails);

    }finally{
      setLoading(false);
    }

  };

  /* ================= CLOSE ================= */

  const handleClose = () => {

    setUsername("");
    setPassword("");
    setErrorMsg("");
    setDebugError("");

    close();

  };

  if(!visible) return null;

  /* ================= UI ================= */

  return (
    <div className="admin-overlay">

      <div className="admin-modal">

        <span
          className="admin-close"
          onClick={handleClose}
        >
          ×
        </span>

        <h2 className="admin-title">
          Admin Login
        </h2>

        <p className="admin-subtitle">
          Authorized access only
        </p>

        {/* USERNAME */}

        <div className="admin-field">

          <label>Username</label>

          <input
            autoFocus
            value={username}
            onChange={(e)=>{
              setUsername(e.target.value);
              setErrorMsg("");
              setDebugError("");
            }}
            onKeyDown={(e)=> e.key==="Enter" && login()}
            placeholder="Enter username"
          />

        </div>


        {/* PASSWORD */}

        <div className="admin-field">

          <label>Password</label>

          <input
            type="password"
            value={password}
            onChange={(e)=>{
              setPassword(e.target.value);
              setErrorMsg("");
              setDebugError("");
            }}
            onKeyDown={(e)=> e.key==="Enter" && login()}
            placeholder="Enter password"
          />

        </div>


        {/* ERROR MESSAGE */}

        {errorMsg && (
          <div className="admin-error">
            {errorMsg}
          </div>
        )}


        {/* DEBUG ERROR */}

        {debugError && (
          <div className="admin-debug">
            <b>System Error :</b>
            <pre>{debugError}</pre>
          </div>
        )}


        {/* LOGIN BUTTON */}

        <button
          className="admin-login-btn"
          onClick={login}
          disabled={loading}
        >
          {loading ? "Checking..." : "Login"}
        </button>


        {/* CANCEL */}

        <button
          className="admin-cancel-btn"
          onClick={handleClose}
        >
          Cancel
        </button>

      </div>

    </div>
  );
}