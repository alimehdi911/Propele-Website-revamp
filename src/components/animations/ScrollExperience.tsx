"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { dayProgress, getDayStageName, sampleDay } from "@/lib/day";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Orchestrates the continuous Canadian day-to-night scroll timeline:
 * - Drives CSS custom properties + 3D dayProgress singleton in sync
 * - Handles staggered entrance reveals on [data-reveal] elements
 * - Coordinates hero mount animation and active nav highlighting
 * - Respects prefers-reduced-motion cleanly
 */
export function ScrollExperience() {
  useGSAP(() => {
    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    dayProgress.reduced = reduced;

    const applyDay = (progress: number) => {
      const p = reduced ? 0 : Math.min(1, Math.max(0, progress));
      dayProgress.current = p;
      const sample = sampleDay(p);
      root.style.setProperty("--bg", sample.bg);
      root.style.setProperty("--paper", sample.paper);
      root.style.setProperty("--fg", sample.fg);
      root.style.setProperty("--muted", sample.muted);
      root.style.setProperty("--line", sample.line);
      root.style.setProperty("--aurora-opacity", sample.auroraOpacity.toFixed(3));
      root.dataset.night = sample.night ? "true" : "false";
      root.dataset.stage = getDayStageName(p);
    };

    applyDay(0);

    if (reduced) {
      gsap.set("[data-reveal], [data-hero-intro]", { opacity: 1, y: 0, clearProps: "transform" });
      return;
    }

    // Master continuous scrubbed timeline synced across the entire document height
    const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    applyDay(window.scrollY / maxScroll());

    ScrollTrigger.create({
      id: "day-to-night-master",
      start: 0,
      end: "max",
      scrub: true,
      onUpdate: (self) => {
        applyDay(self.progress);
      },
    });

    // Subtle masked hero entrance choreography
    const heroEls = gsap.utils.toArray<HTMLElement>("[data-hero-intro]");
    if (heroEls.length > 0) {
      gsap.fromTo(
        heroEls,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.09,
          ease: "power3.out",
          clearProps: "transform",
        },
      );
    }

    // Scroll-triggered staggered reveals across sections
    const reveals = gsap.utils.toArray<HTMLElement>("[data-reveal]");
    reveals.forEach((el) => {
      gsap.fromTo(
        el,
        { y: 26, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.78,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true,
          },
        },
      );
    });

    // Keep active nav link aligned with current section
    const navLinks = gsap.utils.toArray<HTMLAnchorElement>('.nav-links a[href^="#"]');
    navLinks.forEach((link) => {
      const targetId = link.getAttribute("href");
      if (!targetId || targetId === "#") return;
      const section = document.querySelector(targetId);
      if (!section) return;
      ScrollTrigger.create({
        trigger: section,
        start: "top 45%",
        end: "bottom 45%",
        onToggle: (self) => {
          if (self.isActive) {
            navLinks.forEach((a) => a.removeAttribute("aria-current"));
            link.setAttribute("aria-current", "page");
          }
        },
      });
    });

    // Refresh after layout/fonts finish settling
    const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 180);
    return () => {
      window.clearTimeout(refreshTimer);
    };
  });

  return null;
}
