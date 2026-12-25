"use client";

import { useState } from "react";

const areas = [
  {
    title: "Product",
    copy: "Placeholder. Add how Propele decides what to build and how the product improves after launch.",
  },
  {
    title: "Delivery",
    copy: "Placeholder. Add how a dedicated team joins the work and how progress is shared.",
  },
  {
    title: "Support",
    copy: "Placeholder. Add how Propele maintains the product after it is live.",
  },
];

export function HowWeWorkSection() {
  const [active, setActive] = useState(0);

  return (
    <section className="method-stage" id="process">
      <div className="method-layout">
        <div className="method-copy" data-reveal>
          <p className="services-kicker">
            <span />
            How we work
          </p>
          <h2 className="services-title">
            Building the product is only <em>part of the work.</em>
          </h2>
          <p className="method-lede">
            Placeholder. Add the short statement about product, delivery, and support. The three areas below stay until the real method is written.
          </p>
          <div className="method-list">
            {areas.map((area, index) => (
              <button
                type="button"
                key={area.title}
                className={index === active ? "method-row active" : "method-row"}
                onClick={() => setActive(index)}
              >
                <strong>{area.title}</strong>
                <span>{area.copy}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="method-visual" aria-hidden="true">
          {areas.map((area, index) => (
            <div key={area.title} className={`method-orb orb-${index} ${index === active ? "active" : ""}`}>
              <span>{area.title}</span>
            </div>
          ))}
          <div className="method-core">Propele</div>
        </div>
      </div>
    </section>
  );
}
