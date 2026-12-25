"use client";

import { useState } from "react";

const quotes = [1, 2, 3];

export function WhySection() {
  const [quote, setQuote] = useState(0);

  return (
    <section className="why-stage" id="about">
      <div className="why-layout">
        <div className="why-copy" data-reveal>
          <p className="services-kicker">
            <span />
            Why Propele
          </p>
          <h2 className="services-title">
            Our 30-day <em>guarantee.</em>
          </h2>
          <p className="method-lede">
            Placeholder. Propele has not published a 30-day guarantee yet. Add the commitment for the first 30 days, and what happens if that commitment is missed.
          </p>
          <p className="why-link">First-period details placeholder</p>

          <blockquote className="why-quote">
            “Placeholder testimonial {quote + 1}. Add a verified client quote, name, and company.”
          </blockquote>
          <div className="why-person">
            <span className="why-avatar" />
            <span>
              <strong>Client name placeholder</strong>
              <em>Company placeholder</em>
            </span>
            <span className="why-arrows">
              <button type="button" aria-label="Previous review" onClick={() => setQuote((i) => (i + quotes.length - 1) % quotes.length)}>
                ←
              </button>
              <button type="button" aria-label="Next review" onClick={() => setQuote((i) => (i + 1) % quotes.length)}>
                →
              </button>
            </span>
          </div>
        </div>

        <div className="why-globe" aria-hidden="true">
          <div className="globe-sphere">
            <span className="globe-pin">First user placeholder</span>
          </div>
          <p>Globe placeholder. Rotation comes later.</p>
        </div>
      </div>

      <div className="trusted">
        <span>Trusted by</span>
        {["Logo placeholder", "Logo placeholder", "Logo placeholder", "Logo placeholder", "Logo placeholder"].map((label, index) => (
          <span className="logo-slot" key={index}>
            {label}
          </span>
        ))}
      </div>
    </section>
  );
}
