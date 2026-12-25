"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { dayProgress, sampleDay } from "@/lib/day";

export function ScrollExperience() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    dayProgress.reduced = reduced;
    const root = document.documentElement;

    const apply = (progress: number) => {
      dayProgress.current = reduced ? 0 : progress;
      const sample = sampleDay(dayProgress.current);
      root.style.setProperty("--bg", sample.bg);
      root.style.setProperty("--fg", sample.fg);
      root.style.setProperty("--muted", sample.muted);
      root.style.setProperty("--line", sample.line);
      root.dataset.night = sample.night ? "true" : "false";
    };

    apply(0);
    if (reduced) return;

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      apply(max > 0 ? window.scrollY / max : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    gsap.registerPlugin(ScrollTrigger);
    const reveals = gsap.utils.toArray<HTMLElement>("[data-reveal]");
    reveals.forEach((el) => {
      gsap.fromTo(
        el,
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 86%" },
        },
      );
    });

    return () => {
      window.removeEventListener("scroll", onScroll);
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, []);

  return null;
}
