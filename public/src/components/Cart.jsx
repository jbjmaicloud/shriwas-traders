import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./Cart.css";

export default function Cart({
  cart,
  addToCart,
  decreaseQty,
  isAdmin,
  openAdmin
}) {
  const navigate = useNavigate();

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );

  /* ================= REMOVE ITEM ================= */
  const removeItem = (product_id) => {
    addToCart({ product_id, qty: 0 }, true);
  };

  /* ================= INVOICE ACCESS ================= */
  const handleGenerateInvoice = () => {
    if (!isAdmin) {
      Swal.fire({
        icon: "warning",
        title: "Admin Login Required",
        text: "Please login as admin to generate invoice",
        confirmButtonText: "Login",
        showCancelButton: true
      }).then((result) => {
        if (result.isConfirmed) openAdmin();
      });
      return;
    }

    navigate("/invoice");
  };

  return (
    <section className="cart-section">
      <h2>Shopping Cart</h2>

      {cart.length === 0 && <p className="empty">Your cart is empty</p>}

      {cart.map((item) => (
        <div className="cart-row" key={item.product_id}>
          {/* PRODUCT INFO */}
          <div className="cart-product">
            <strong>{item.product_name}</strong>
            <p>₹ {item.price}</p>
          </div>

          {/* QUANTITY INPUT */}
          <input
            type="number"
            min="0"
            value={item.qty}
            onChange={(e) => {
              const value = Number(e.target.value);

              if (isNaN(value) || value < 0) return;

              // ✅ If 0 → remove
              if (value === 0) {
                removeItem(item.product_id);
                return;
              }

              addToCart(
                {
                  product_id: item.product_id,
                  product_name: item.product_name,
                  price: item.price,
                  qty: value
                },
                true
              );
            }}
          />

          {/* SUBTOTAL */}
          <div className="cart-subtotal">
            ₹ {item.price * item.qty}
          </div>

          {/* REMOVE BUTTON */}
          <button
            className="remove-btn"
            onClick={() => removeItem(item.product_id)}
          >
            Remove
          </button>
        </div>
      ))}

      {cart.length > 0 && (
        <>
          <div className="cart-total">
            Total: ₹ {total}
          </div>

          <div className="cart-actions">
            <button onClick={() => navigate("/products")}>
              Continue Shopping
            </button>

            <button onClick={handleGenerateInvoice}>
              Generate Invoice
            </button>
          </div>
        </>
      )}
    </section>
  );
}
