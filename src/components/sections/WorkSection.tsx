"use client";

import { useState } from "react";

const projects = [1, 2, 3, 4, 5].map((n) => ({
  n: String(n).padStart(2, "0"),
  title: `Project title placeholder ${String(n).padStart(2, "0")}`,
  copy: "Placeholder. Add the project summary, the problem, and what Propele delivered.",
  metric: "Metric placeholder",
  metricNote: "Add a verified result",
  screen: "Screen placeholder",
}));

export function WorkSection() {
  const [index, setIndex] = useState(0);
  const project = projects[index];

  return (
    <section className="work-stage" id="work">
      <div className="work-layout">
        <div className="work-copy" data-reveal>
          <p className="work-meta">
            <span>Selected work</span>
            <span className="work-count">
              {project.n} <i /> 05
            </span>
          </p>
          <h2>{project.title}</h2>
          <p className="work-summary">{project.copy}</p>
          <p className="work-metric">
            <strong>{project.metric}</strong>
            <span>{project.metricNote}</span>
          </p>
          <div className="work-actions">
            <span className="case-btn">Case study link placeholder</span>
            <button type="button" aria-label="Previous project" onClick={() => setIndex((i) => (i + projects.length - 1) % projects.length)}>
              ←
            </button>
            <button type="button" aria-label="Next project" onClick={() => setIndex((i) => (i + 1) % projects.length)}>
              →
            </button>
          </div>
          <p className="work-all">All success stories placeholder</p>
        </div>

        <div className="work-visual">
          <div className="work-phone">
            <div className="work-screen">
              <p>{project.title}</p>
              <span>{project.screen}</span>
            </div>
          </div>
          <div className="screen-switch">
            <span>‹</span>
            <span>{project.screen}</span>
            <span>›</span>
          </div>
        </div>
      </div>
    </section>
  );
}
