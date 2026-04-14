import "./Footer.css";
import { Link } from "react-router-dom";
import {
    FaGlobe,
    FaInstagram,
    FaWhatsapp,
    FaYoutube
  } from "react-icons/fa";
  

export default function Footer() {
  return (
    <footer className="st-footer">
      <div className="st-footer-container">
        {/* BRAND */}
        <div className="st-footer-brand">
          <h3>
          SHRIWAS <span>TRADERS</span>
          </h3>
          <p>
            Your trusted supplier of <strong>Cement, Iron, Sanitary</strong> and
            complete <strong>Hardware materials</strong>.
          </p>

          {/* SOCIAL ICONS */}
          {/* SOCIAL ICONS */}
<div className="st-socials">

{/* Website */}
<a
  href="https://shriwastraders.com/"
  target="_blank"
  rel="noopener noreferrer"
  aria-label="Website"
>
  <FaGlobe />
</a>

{/* Instagram */}
<a
  href="https://shriwastraders.com/"
  target="_blank"
  rel="noopener noreferrer"
  aria-label="Instagram"
>
  <FaInstagram />
</a>

{/* WhatsApp */}
<a
  href="https://wa.me/919881737001"
  target="_blank"
  rel="noopener noreferrer"
  aria-label="WhatsApp"
>
  <FaWhatsapp />
</a>

{/* YouTube */}
<a
  href="https://shriwastraders.com/"
  target="_blank"
  rel="noopener noreferrer"
  aria-label="YouTube"
>
  <FaYoutube />
</a>

</div>
        </div>

        {/* LINKS */}
        <div className="st-footer-links">
  <h5>Quick Links</h5>

  <ul>

    <li>
      <Link to="/">Home</Link>
    </li>

    <li>
      <Link to="/products">Products</Link>
    </li>

    <li>
      <Link to="/about">About Us</Link>
    </li>

    <li>
      <Link to="/contact">Contact</Link>
    </li>

  </ul>
</div>

        {/* CONTACT */}
        <div className="st-footer-contact">
          <h5>Contact</h5>
          <p>📍 Shriwas Traders,
                GRXW+RG9, Bidkar Ward,
                Sindhi Colony, Hinganghat,
                Maharashtra – 442301</p>
          <p>
            📞 <a href="tel:8275116547">+91 98817 37001</a>
          </p>
          <p>
            ✉️ <a href="mailto:shrivastraders@gmail.com">
            Shriwastraders@gmail.com
            </a>
          </p>
        </div>

        {/* NEWSLETTER */}
        <div className="st-footer-newsletter">
          <h5>Newsletter</h5>
          <p>Subscribe for product updates & offers.</p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              alert("Subscribed successfully!");
            }}
          >
            <input
              type="email"
              placeholder="Enter your email"
              required
            />
            <button type="submit">Subscribe</button>
          </form>
        </div>
      </div>

      {/* BOTTOM */}
      <div className="st-footer-bottom">
        © {new Date().getFullYear()} JBJMAI Cloud Pvt Ltd. All Rights Reserved.
      </div>
    </footer>
  );
}
