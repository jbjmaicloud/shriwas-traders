import "./AboutUs.css";

export default function AboutUs() {
  return (
    <section className="about-section" id="about">
      <div className="about-container">
        {/* IMAGE SIDE */}
        <div className="about-image">
          <img
            src="/images/hero.jpeg"
            alt="Shrivas Traders Hardware Store"
          />
        </div>

        {/* CONTENT SIDE */}
        <div className="about-content">
          <span className="about-tag">About Us</span>

          <h2>
            Your Trusted <span>Hardware & Sanitary</span> Partner
          </h2>

          <p>
            <strong>Shriwas Traders</strong> is a trusted name in supplying
            high-quality construction and sanitary materials. We provide
            everything required for residential, commercial, and industrial
            projects — all under one roof.
          </p>

          <p>
            From <strong>cement & iron rods</strong> to modern
            <strong> wash basins, toilet commodes, taps, mixers</strong> and
            complete sanitary fittings, we focus on durability, reliability,
            and long-term value.
          </p>

          <ul className="about-list">
            <li>✔ Premium Cement & Steel Materials</li>
            <li>✔ Sanitary Ware – Basins, Commodes, Seats</li>
            <li>✔ Taps, Mixers & Bathroom Accessories</li>
            <li>✔ Trusted Brands & Genuine Products</li>
          </ul>

          
         
        </div>
      </div>
    </section>
  );
}
