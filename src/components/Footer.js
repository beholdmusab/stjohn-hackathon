"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import BrandMark from "./BrandMark";

export default function Footer() {
  const [year, setYear] = useState(null);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="site-footer">
      <div className="footer-main">
        <Link className="footer-brand" href="/#intro">
          <BrandMark className="footer-brand-mark" size={26} /> ST. JOHN&apos;S HACKATHON CLUB
        </Link>
        <p>
          A student community at St. John for building, experimenting, and
          learning together.
        </p>
        <a className="footer-email" href="mailto:hackathon@stjohn.edu.et">
          hackathon@stjohn.edu.et ↗
        </a>
      </div>
      <div className="footer-bottom">
        <nav className="footer-nav" aria-label="Footer navigation">
          <Link href="/#take-part">Take part</Link>
          <Link href="/#projects">Projects</Link>
          <Link href="/#news">News</Link>
          <Link href="/calendar">Calendar</Link>
          <Link href="/winners">Winners</Link>
          <Link href="/#past-events">Past events</Link>
          <Link href="/#how-we-work">How we work</Link>
          <Link href="/register">Join</Link>
          <Link href="/#contact">Contact</Link>
        </nav>
        <span>© <span id="copyright-year">{year ?? ""}</span> ST. JOHN&apos;S HACKATHON CLUB</span>
        <a href="https://stjohn.edu.et" target="_blank" rel="noreferrer">
          ST. JOHN SCHOOL ↗
        </a>
      </div>
    </footer>
  );
}
