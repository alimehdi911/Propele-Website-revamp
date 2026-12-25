"use client";

import { useState } from "react";
import { serviceGroups } from "@/lib/content";

export function ServicesSection() {
  const [active, setActive] = useState(0);

  return (
    <section className="services-stage" id="services">
      <div className="services-layout">
        <div className="services-copy" data-reveal>
          <p className="services-kicker">
            <span />
            Services
          </p>
          <h2 className="services-title">
            One team for the <em>whole build.</em>
          </h2>

          <div className="service-accordion">
            {serviceGroups.map((group, index) => {
              const open = index === active;
              return (
                <article className={open ? "service-row open" : "service-row"} key={group.n}>
                  <button
                    type="button"
                    className="service-toggle"
                    aria-expanded={open}
                    onClick={() => setActive(index)}
                  >
                    <span className="service-num">{group.n}</span>
                    <span className="service-name">{group.title}</span>
                    <span className="service-icon" aria-hidden="true">
                      {open ? "×" : "+"}
                    </span>
                  </button>
                  {open && (
                    <div className="service-detail">
                      <p>{group.copy}</p>
                      <a href="https://propele.ca/services/">
                        {group.link} <span aria-hidden="true">→</span>
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <a className="services-all" href="https://propele.ca/services/">
            Explore all services <span aria-hidden="true">↗</span>
          </a>
        </div>

        <div className="services-visual">
          <div className="layer-stack">
            {serviceGroups.map((group, index) => (
              <button
                type="button"
                key={group.n}
                className={index === active ? "layer active" : "layer"}
                style={{ ["--i" as string]: index }}
                onClick={() => setActive(index)}
                tabIndex={-1}
              >
                <span className="layer-face" />
              </button>
            ))}
          </div>
          <ol className="layer-index">
            {serviceGroups.map((group, index) => (
              <li key={group.n}>
                <button
                  type="button"
                  className={index === active ? "active" : ""}
                  aria-label={`Show ${group.title}`}
                  onClick={() => setActive(index)}
                >
                  {group.n}
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
