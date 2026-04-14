import "./Hero.css";
import { Link } from "react-router-dom";
export default function Hero() {
  return (
    <section className="hw-hero">
      <div className="hw-hero-overlay"></div>

      <div className="hw-hero-content container">
      <h1 className="hero-title">
      SHRIWAS <span>TRADERS</span>
</h1>

<p className="hero-subtitle">
  Trusted supplier of <strong>Cement</strong>, <strong>Iron</strong>,
  <strong> Sanitary</strong> & complete hardware materials
</p>


<div className="hw-hero-actions">

<Link to="/products" className="btn btn-warning">
  View Products
</Link>

<Link to="/contact" className="btn btn-outline-light">
  Contact Us
</Link>

</div>
      </div>
    </section>
  );
}
