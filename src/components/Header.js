"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import BrandMark from "./BrandMark";

const sections = [
  { id: "take-part", title: "Take Part", path: "/#take-part" },
  { id: "projects", title: "Projects", path: "/projects" },
  { id: "news", title: "News", path: "/#news" },
  { id: "calendar", title: "Calendar", path: "/calendar" },
  { id: "winners", title: "Winners", path: "/winners" },
  { id: "past-events", title: "Past Events", path: "/#past-events" },
  { id: "contact", title: "Contact", path: "/contact" },
  { id: "share-work", title: "Share Your Work", path: "/share" },
];

const positionLabels = [
  ["01", "INTRO"],
  ["02", "HACKATHONS"],
  ["03", "PROJECTS"],
  ["04", "NEWS"],
  ["05", "HOW WE WORK"],
  ["06", "CONTACT"],
];

export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState(positionLabels[0]);

  const onHome = pathname === "/";

  useEffect(() => {
    let frame = 0;
    const update = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(window.scrollY / max, 1) : 0);
      setScrolled(window.scrollY > 8);

      if (onHome) {
        const nodes = [...document.querySelectorAll("[data-section-number]")];
        const marker = (document.querySelector(".site-header")?.getBoundingClientRect().height || 76) + 60;
        let current = nodes[0];
        nodes.forEach((section) => {
          if (section.getBoundingClientRect().top <= marker) current = section;
        });
        if (window.scrollY + window.innerHeight >= doc.scrollHeight - 2) current = nodes.at(-1);
        if (current) setActive([current.dataset.sectionNumber, current.dataset.sectionTitle]);
      }
      frame = 0;
    };
    const request = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [onHome]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className={`site-header${scrolled ? " is-scrolled" : ""}`}>
      <Link className="brand" href="/" aria-label="St. John's Hackathon Club home">
        <BrandMark className="brand-mark-svg" size={36} />
        <span className="brand-name">HACKATHON<br />CLUB</span>
      </Link>

      <div className="header-location" aria-label="Current section">
        <span id="section-current-number">{active[0]}</span>
        <span className="header-location-total">/ 6</span>
        <span className="header-location-name" id="section-current-title">{active[1]}</span>
      </div>

      <button
        className="menu-toggle"
        type="button"
        aria-label={open ? "Close navigation" : "Open navigation"}
        aria-expanded={open}
        aria-controls="main-navigation"
        onClick={() => setOpen((value) => !value)}
      >
        <span /><span /><span />
      </button>

      <nav className="main-nav" id="main-navigation" aria-label="Main navigation" data-open={open}>
        {sections.map((item) => (
          <Link
            key={item.id}
            href={item.path}
            className={item.id === "share-work" ? "nav-share" : undefined}
            onClick={() => setOpen(false)}
          >
            {item.title}
          </Link>
        ))}
        <span className="auth-nav">
          <Link className="public-register" href="/register">Register</Link>
        </span>
      </nav>

      <div className="reading-progress" aria-hidden="true">
        <span id="reading-progress-fill" style={{ transform: `scaleX(${progress})` }} />
      </div>
    </header>
  );
}
