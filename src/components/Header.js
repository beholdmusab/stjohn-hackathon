"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import BrandMark from "./BrandMark";

const navLinks = [
  { label: "About", path: "/" },
  { label: "Hackathons", path: "/hackathons" },
  { label: "Projects", path: "/projects" },
  { label: "How it works", path: "/community" },
  { label: "Share your work", path: "/share-your-work" },
  { label: "Contact", path: "/contact" },
];

export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className={`site-header hc-header${scrolled ? " is-scrolled" : ""}`}>
      <Link className="hc-logo" href="/" aria-label="St. John's Hackathon Club home">
        <span className="hc-logo-mark">
          <BrandMark size={34} />
        </span>
        <span className="hc-logo-text">
          Hack <span>Club</span>
        </span>
      </Link>

      <button
        className="hc-menu-toggle"
        type="button"
        aria-label={open ? "Close navigation" : "Open navigation"}
        aria-expanded={open}
        aria-controls="main-navigation"
        onClick={() => setOpen((value) => !value)}
      >
        <span />
        <span />
      </button>

      <nav
        className={`hc-nav${open ? " is-open" : ""}`}
        id="main-navigation"
        aria-label="Main navigation"
      >
        {navLinks.map((item) => {
          const active =
            item.path === "/" ? pathname === "/" : pathname.startsWith(item.path);
          return (
            <Link
              key={item.path}
              href={item.path}
              className={`hc-nav-link${active ? " is-active" : ""}`}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          );
        })}
        <span className="hc-nav-actions">
          <Link className="hc-nav-cta" href="/register">
            Join the community
          </Link>
        </span>
      </nav>
    </header>
  );
}
