"use client";

import Link from "next/link";
import { useState } from "react";
import { getSupabase } from "@/lib/supabase";
import BrandMark from "./BrandMark";

export default function RegisterForm() {
  const [message, setMessage] = useState(null);
  const [sending, setSending] = useState(false);

  const say = (text, kind = "success") => setMessage({ text, kind });

  const submit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    if (values.website) {
      form.reset();
      say("Thanks. Your registration has been received.");
      return;
    }
    const db = getSupabase();
    if (!db) {
      say("Registration is temporarily unavailable. Please contact the club.", "error");
      return;
    }
    setSending(true);
    // Validate that a grade was selected
    if (!values.grade) {
      say("Please select your grade.", "error");
      setSending(false);
      return;
    }
    try {
      const { error } = await db.from("member_registrations").insert({
        full_name: values.full_name.trim(),
        email: values.email.trim().toLowerCase(),
        grade: values.grade,
        interests: (values.interests || "").trim(),
      });
      if (error) {
        if (error.code === "23505") throw new Error("This email has already been registered.");
        throw error;
      }
      form.reset();
      say("Registration received. The club organizers will be in touch.");
    } catch (error) {
      say(error.message || "Could not submit your registration. Please try again.", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="account-main account-register-main" id="register-main">
      <aside className="account-aside">
        <p className="eyebrow"><span>STUDENT REGISTRATION</span></p>
        <h1>Make room<br /><em>to make.</em></h1>
        <p>Tell us a little about yourself. No account, password, or email confirmation is needed.</p>
        <span className="account-aside-mark" aria-hidden="true">STJ<br />HC<span>+</span></span>
      </aside>
      <section className="account-form-wrap" aria-labelledby="page-title">
        <p className="section-kicker">STJHC / JOIN THE CLUB</p>
        <h2 id="page-title">Register your interest.</h2>
        <p>This form is for St. John&apos;s students. Your details will be visible to the club organizers so they can follow up.</p>
        {message && (
          <div className="auth-message" data-kind={message.kind} role="status" aria-live="polite">
            {message.kind === "success" && <span className="success-pop">✓</span>}{message.text}
          </div>
        )}
        <form id="member-register-form" onSubmit={submit}>
          <label htmlFor="full-name">Full name</label>
          <input id="full-name" name="full_name" autoComplete="name" minLength={2} maxLength={100} required />
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" maxLength={254} required />
          <label htmlFor="grade">Grade</label>
          <select
        id="grade"
        name="grade"
        value={values.grade}
        onChange={e => {
          // silently update the hidden FormData value; we'll read from form manually
        }}
        required>
            <option value="" disabled>Select your grade</option>
            <option value="9">Grade 9</option>
            <option value="10">Grade 10</option>
            <option value="11">Grade 11</option>
            <option value="12">Grade 12</option>
          </select>
{values.grade === "" && <p className="error-text" style={{color: "var(--ink)"}}>Please select your grade.</p>}
          <label htmlFor="interests">What are you interested in building?</label>
          <textarea id="interests" name="interests" rows={3} maxLength={500} placeholder="Software, electronics, robotics, design, AI, or anything else?" />
          <div className="register-honeypot" aria-hidden="true">
            <label htmlFor="website">Leave this field empty</label>
            <input id="website" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          <button className="account-submit" type="submit" disabled={sending}>{sending ? "Sending…" : <>Send registration <span>↗</span></>}</button>
        </form>
        <div className="auth-links"><a href="mailto:hackathon@stjohn.edu.et">Questions? Contact the club</a></div>
      </section>
    </main>
  );
}

export function AccountHeader() {
  return (
    <header className="account-header">
      <Link className="brand" href="/">
        <BrandMark className="brand-mark-svg" size={36} />
        <span className="brand-name">HACK<br />CLUB</span>
      </Link>
      <Link href="/" className="account-return">← Public website</Link>
    </header>
  );
}
