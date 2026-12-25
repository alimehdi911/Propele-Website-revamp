"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { nav } from "@/lib/content";

export function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="wrap nav">
        <a href="#top" aria-label="Propele home">
          <img className="logo-img" src="/propele-logo.png" alt="Propele" />
        </a>
        <nav className="nav-links" aria-label="Main">
          {nav.map((item) => (
            <a key={item.href} href={item.href} aria-current={item.href === "#top" ? "page" : undefined}>
              {item.label}
            </a>
          ))}
        </nav>
        <a className="btn header-cta" href="#contact">
          Let&apos;s Talk
        </a>
        <button className="menu-btn" type="button" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((v) => !v)}>
          {open ? "Close" : "Menu"}
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-nav"
            className="drawer open"
            aria-label="Mobile"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            {nav.map((item) => (
              <a key={item.href} href={item.href} onClick={() => setOpen(false)}>
                {item.label}
              </a>
            ))}
            <a className="btn" href="#contact" onClick={() => setOpen(false)}>
              Let&apos;s Talk
            </a>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
