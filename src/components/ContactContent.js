"use client";

import { useState } from "react";
import Reveal from "./Reveal";

function CopyEmail() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText("hackathon@stjohn.edu.et");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard not available */
    }
  };
  return (
    <>
      <button type="button" className="copy-email-btn" onClick={copy} aria-label="Copy email address">
        {copied ? "COPIED ✓" : "COPY"}
      </button>
      <div className={`copy-toast${copied ? " show" : ""}`} role="status">
        Email copied to clipboard
      </div>
    </>
  );
}

export default function ContactContent() {
  return (
    <main id="main-content">
      <section
        className="contact-section page-section"
        id="contact"
        data-section-number="07"
        data-section-title="CONTACT"
        aria-labelledby="contact-title"
      >
        <div className="contact-panel">
          <div className="section-marker contact-marker">
            <span>07</span>
            <i />
            <b>CONTACT</b>
          </div>
          <div className="contact-copy">
            <h2 id="contact-title">
              Have a question
              <br />
              <em>or an idea?</em>
            </h2>
            <p>Write to the club and tell us what you’re curious about.</p>
          </div>
          <a className="contact-email" href="mailto:hackathon@stjohn.edu.et">
            hackathon@stjohn.edu.et <span>↗</span>
          </a>
          <CopyEmail />
        </div>

        <div className="contact-info-grid" aria-labelledby="contact-info-title">
          <div className="contact-info-heading">
            <p className="section-kicker">BEFORE YOU WRITE</p>
            <h3 id="contact-info-title">A few ways we can help.</h3>
          </div>
          {[
            [
              "JOINING THE CLUB",
              "Tell us your grade and what you’d like to build. Registration takes under a minute.",
            ],
            [
              "STARTING A PROJECT",
              "Have an idea but no team? Write to us — we’ll help you find people with different skills.",
            ],
            [
              "HACKATHON QUESTIONS",
              "Eligibility, dates, and team rules are stated in each event brief. If something is unclear, ask.",
            ],
            [
              "PARTNERING OR VISITING",
              "Teachers, alumni, and local builders are welcome. Let us know how you’d like to take part.",
            ],
          ].map(([label, text], index) => (
            <Reveal className="contact-info-card" key={label} delay={index * 70}>
              <span>{label}</span>
              <p>{text}</p>
            </Reveal>
          ))}
        </div>
      </section>
    </main>
  );
}