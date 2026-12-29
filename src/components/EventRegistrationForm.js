"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

const REGISTRATION_OPENS_AT = new Date("2026-12-31T21:00:00.000Z").getTime();

export default function EventRegistrationForm() {
  const [participation, setParticipation] = useState("solo");
  const [registrationOpen, setRegistrationOpen] = useState(() => Date.now() >= REGISTRATION_OPENS_AT);
  useEffect(() => {
    if (Date.now() >= REGISTRATION_OPENS_AT) { setRegistrationOpen(true); return; }
    const timer = window.setTimeout(() => setRegistrationOpen(true), REGISTRATION_OPENS_AT - Date.now());
    return () => window.clearTimeout(timer);
  }, []);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState(null);

  async function submit(event) {
    event.preventDefault();
    if (!registrationOpen) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    if (values.website) {
      form.reset();
      setParticipation("solo");
      setMessage({ type: "success", text: "Thanks — your registration has been received." });
      return;
    }
    const db = getSupabase();
    if (!db) {
      setMessage({ type: "error", text: "Registration is temporarily unavailable. Please try again later or contact the club." });
      return;
    }
    setSending(true);
    setMessage(null);
    try {
      const { data, error } = await db.functions.invoke("submit-ai-hackathon-application", {
        body: {
          full_name: String(values.full_name || "").trim(),
          email: String(values.email || "").trim().toLowerCase(),
          grade: values.grade,
          class_section: String(values.class_section || "").trim(),
          phone: String(values.phone || "").trim() || null,
          participation: values.participation === "team" ? "team" : "solo",
          team_preference: values.participation === "team" ? "have_team" : values.participation === "looking_for_team" ? "looking_for_team" : "individual",
          team_name: values.participation === "team" ? String(values.team_name || "").trim() : null,
          team_members: String(values.team_members || "").trim() || null,
          project_name: String(values.project_name || "").trim() || null,
          project_idea: String(values.project_idea || "").trim() || null,
          ai_tools: String(values.ai_tools || "").trim() || null,
          website: values.website || "",
        },
      });
      if (error) {
        let detail = "We couldn’t submit your application. Check your details and try again.";
        try { detail = (await error.context?.json())?.error || detail; } catch { /* keep safe fallback */ }
        throw new Error(detail);
      }
      if (!data?.success) throw new Error(data?.error || "We couldn’t submit your application.");
      form.reset();
      setParticipation("solo");
      setMessage({ type: "success", text: "Registration received. The Hackathon Club organizers will review it and contact you by email." });
    } catch (error) {
      console.error("Hackathon registration failed:", error);
      setMessage({ type: "error", text: "We couldn’t submit your registration. Check your details and try again. If it keeps failing, contact hackathon@stjohn.edu.et." });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="event-form-wrap">
      <form className="event-registration-form" onSubmit={submit}>
        {!registrationOpen && <p className="event-form-closed" role="status">Registration opens January 1, 2027 at 12:00 AM (Ethiopia time).</p>}
        <fieldset className="event-form-fieldset" disabled={!registrationOpen}>
        <div className="event-form-heading"><span>APPLICATION / 001</span><b>YOUR DETAILS</b></div>
        <div className="event-form-grid">
          <label>Full name <input name="full_name" autoComplete="name" minLength={2} maxLength={120} required placeholder="Your full name" /></label>
          <label>Email address <input name="email" type="email" autoComplete="email" maxLength={254} required placeholder="you@example.com" /></label>
          <label>Grade <select name="grade" required defaultValue=""><option value="" disabled>Select grade</option><option>Grade 9</option><option>Grade 10</option><option>Grade 11</option><option>Grade 12</option></select></label>
          <label>Class / section <input name="class_section" maxLength={40} required placeholder="e.g. 10A" /></label>
          <label className="event-form-full">Phone number <span className="event-form-optional">OPTIONAL</span><input name="phone" type="tel" maxLength={40} autoComplete="tel" placeholder="Optional contact number" /></label>
        </div>
        <div className="event-form-divider"><span>HOW ARE YOU PARTICIPATING?</span></div>
        <div className="event-participation-options">
          <label><input type="radio" name="participation" value="solo" checked={participation === "solo"} onChange={() => setParticipation("solo")} /> <span><b>Solo</b><small>I’m entering on my own</small></span></label>
          <label><input type="radio" name="participation" value="looking_for_team" checked={participation === "looking_for_team"} onChange={() => setParticipation("looking_for_team")} /> <span><b>Looking for teammates</b><small>Organizers can help coordinate privately</small></span></label>
          <label><input type="radio" name="participation" value="team" checked={participation === "team"} onChange={() => setParticipation("team")} /> <span><b>With a team</b><small>I already have a team</small></span></label>
        </div>
        {participation === "team" && <div className="event-form-grid event-team-fields"><label>Team name <input name="team_name" required minLength={2} maxLength={100} placeholder="Your team name" /></label><label>Team members <span className="event-form-optional">NAMES / GRADES</span><textarea name="team_members" rows={2} required maxLength={500} placeholder="List your teammates" /></label></div>}
        <div className="event-form-divider"><span>WHAT MIGHT YOU BUILD?</span><small>YOU CAN CHANGE YOUR IDEA LATER.</small></div>
        <div className="event-form-grid">
          <label className="event-form-full">Project name <span className="event-form-optional">OPTIONAL</span><input name="project_name" maxLength={120} placeholder="A working title, if you have one" /></label>
          <label className="event-form-full">Your idea <span className="event-form-optional">OPTIONAL</span><textarea name="project_idea" rows={3} maxLength={1200} placeholder="What problem would you like to solve?" /></label>
          <label className="event-form-full">AI tools you might use <span className="event-form-optional">OPTIONAL</span><input name="ai_tools" maxLength={300} placeholder="e.g. ChatGPT, Claude, Gemini, or not sure yet" /></label>
        </div>
        <div className="event-form-honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        </fieldset>
        {message && <p className="event-form-message" data-kind={message.type} role="status" aria-live="polite">{message.type === "success" ? "✓ " : "! "}{message.text}</p>}
        <button className="event-primary-button event-form-submit event-form-locked" type="submit" disabled={!registrationOpen || sending} aria-disabled={!registrationOpen || sending}>{registrationOpen ? (sending ? "Submitting…" : "Submit application") : "Opens January 1"}</button>
        <p className="event-form-privacy">Your team preference is visible only to authorized organizers. Contact details are never listed publicly. No account or password is required.</p>
      </form>
    </div>
  );
}
