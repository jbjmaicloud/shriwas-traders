import { useEffect, useState, useMemo } from "react";
import "./ProductList.css";

export default function ProductList({ cart, addToCart }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  /* ================= FETCH PRODUCTS ================= */
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch("https://api.mahayashada.org/shrivas/api/products");
        const data = await res.json();
        setProducts(data);
      } catch (err) {
        console.error("Product fetch failed", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  /* ================= CART QTY ================= */
  const getQty = (product_id) => {
    const item = cart.find((i) => i.product_id === product_id);
    return item ? item.qty : 0;
  };

  /* ================= SEARCH ================= */
  const filteredProducts = useMemo(() => {
    if (!search.trim()) return products;

    return products.filter((p) =>
      `${p.product_name} ${p.brand} ${p.size} ${p.description || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [search, products]);

  return (
    <section className="prd-section" id="products">
      {/* HEADER */}
      <div className="prd-header">
        <h2 className="prd-title">
          Explore Our <span>Products</span>
        </h2>

        <p className="prd-subtitle">
          Premium Hardware & Building Materials for Every Project
        </p>

        <div className="prd-search-outer">
          <div className="prd-search-inner">
            <span className="prd-search-icon">🔍</span>

            <input
              className="prd-search-input"
              placeholder="Search by product, brand, size..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <button className="prd-search-btn">Search</button>
          </div>
        </div>
      </div>

      {/* CONTENT */}
      {loading ? (
        <div className="prd-loading">Loading products…</div>
      ) : filteredProducts.length === 0 ? (
        <div className="prd-empty">No products found</div>
      ) : (
        <div className="prd-grid">
          {filteredProducts.map((p) => {
            const qty = getQty(p.product_id);

            const cartProduct = {
              product_id: p.product_id,
              product_name: p.product_name,
              price: p.price
            };

            return (
              <div className="prd-card" key={p.product_id}>
                {/* IMAGE */}
                <img
                  src={`/images/${p.product_id}.jpg`}
                  alt={p.product_name}
                  loading="lazy"
                  onError={(e) => {
                    e.target.onerror = null;
                    if (!e.target.src.includes(".png")) {
                      e.target.src = `/images/${p.product_id}.png`;
                    } else {
                      e.target.src = "/images/no-image.png";
                    }
                  }}
                />

                <div className="prd-body">
                  <h5>{p.product_name}</h5>

                  <div className="prd-meta">
                    {p.brand} | {p.size} | {p.uom}
                  </div>

                  {p.description && (
                    <p className="prd-desc">{p.description}</p>
                  )}

<div className="prd-footer">
  <span className="price">₹ {p.price}</span>

  {qty === 0 ? (
    <button
      className="prd-btn"
      onClick={() =>
        addToCart({ ...cartProduct, qty: 1 }, true)
      }
    >
      Add to Cart
    </button>
  ) : (
    <input
      type="number"
      min="0"
      step="1"
      className="qty-input"
      value={qty}
      onChange={(e) => {
        const value = e.target.value;

        if (value === "") return;

        const number = parseInt(value);

        // block negative
        if (isNaN(number) || number < 0) return;

        addToCart(
          {
            ...cartProduct,
            qty: number
          },
          true
        );
      }}
    />
  )}
</div>

                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
