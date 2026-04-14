import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./Header.css";

export default function Header({
  isAdmin,
  setAdmin,
  openAdmin,
  cartCount
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    Swal.fire({
      title: "Logout Confirmation",
      text: "Are you sure you want to logout?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, Logout",
      cancelButtonText: "Cancel",
    }).then((result) => {
      if (result.isConfirmed) {
        localStorage.removeItem("isAdmin");
        setAdmin(false);
        navigate("/");
      }
    });
  };

  return (
    <header className="st-navbar">
      <div className="st-nav-container">

        {/* BRAND */}
        <div className="st-brand" onClick={() => navigate("/")}>
          SHRIWAS <span>TRADERS</span>
        </div>

        {/* MENU */}
        <ul className={`st-menu ${menuOpen ? "active" : ""}`}>
          <li><NavLink to="/" onClick={closeMenu}>Home</NavLink></li>
          <li><NavLink to="/products" onClick={closeMenu}>Products</NavLink></li>
          <li><NavLink to="/about" onClick={closeMenu}>About</NavLink></li>
          <li><NavLink to="/contact" onClick={closeMenu}>Contact</NavLink></li>

          {isAdmin && (
            <li className="st-submenu">
              <span className="st-submenu-title">Reports ▾</span>
              <ul className="st-submenu-list">
               
                <li><NavLink to="/quick-invoice" onClick={closeMenu}>Quick Invoice</NavLink></li>
                <li><NavLink to="/all-invoices" onClick={closeMenu}>All Invoice</NavLink></li>
                <li><NavLink to="/purchase" onClick={closeMenu}>Purchases Bill</NavLink></li>
                <li><NavLink to="/purchase-list" onClick={closeMenu}> View All Purchases Bill</NavLink></li>
                
                <li>
    <NavLink to="/cancel-invoice" onClick={closeMenu}>
      Cancel Invoice
    </NavLink>
  </li>
                
 

               
               
              </ul>
            </li>
          )}
        </ul>

        {/* ACTIONS */}
        <div className="st-actions">
          <button
            className="st-cart-btn"
            onClick={() => navigate("/cart")}
          >
            🛒
            {cartCount > 0 && (
              <span className="st-cart-badge">{cartCount}</span>
            )}
          </button>

          {!isAdmin ? (
            <button className="st-admin-btn" onClick={openAdmin}>
              Admin Login
            </button>
          ) : (
            <>
              <button
                className="st-admin-btn dashboard"
                onClick={() => navigate("/admin-dashboard")}
              >
                Dashboard
              </button>

              <button
                className="st-admin-btn logout"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          )}

          {/* HAMBURGER */}
          <div
            className={`st-hamburger ${menuOpen ? "open" : ""}`}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      </div>
    </header>
  );
}
