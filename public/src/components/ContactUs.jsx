import "./ContactUs.css";

export default function ContactUs() {
  return (
    <section className="contact-section" id="contact">
      <div className="contact-container">
        {/* LEFT INFO */}
        <div className="contact-info">
          <span className="contact-tag">Contact Us</span>

          <h2>
            Get in Touch with <span>SHRIWAS TRADERS</span>
          </h2>

          <p>
            Visit our store or contact us for all your
            <strong> cement, iron, sanitary & hardware</strong> needs.
            We are always ready to help you with the right materials.
          </p>

          <div className="contact-cards">
            <div className="contact-card">
              <h4>📍 Address</h4>
              <p>
                Shriwas Traders,<br />
                GRXW+RG9, Bidkar Ward,<br />
                Sindhi Colony, Hinganghat,<br />
                Maharashtra – 442301
              </p>
            </div>

            <div className="contact-card">
              <h4>📞 Phone</h4>
              <p>
                <a href="tel:09881737001">+91 98817 37001</a>
              </p>
            </div>

            <div className="contact-card">
              <h4>💬 WhatsApp</h4>
              <p>
                <a
                  href="https://wa.me/919881737001"
                  target="_blank"
                  rel="noreferrer"
                >
                  Chat on WhatsApp
                </a>
              </p>
            </div>

            <div className="contact-card">
              <h4>✉️ Email</h4>
              <p>
                <a href="mailto:shrivastraders@gmail.com">
                Shriwastraders@gmail.com
                </a>
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT MAP */}
        <div className="contact-map">
          <iframe
            title="Shrivas Traders Location"
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3769.5037840121527!2d78.84425!3d20.54952!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bd365a7ac986bdd%3A0xa2b5cc077a60d61f!2sSHRIWAS%20TRADERS!5e0!3m2!1sen!2sin!4v1770458798911"
            loading="lazy"
            allowFullScreen
          ></iframe>
        </div>
      </div>
    </section>
  );
}
