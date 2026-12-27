"use client";

import { useState } from "react";
import { getSupabase } from "@/lib/supabase";

const REGISTRATION_OPEN = false;
const categories = ["Hardware", "Software", "AI", "Electronics/IoT", "Robotics", "Other"];

export default function BuildBeyondRegistrationForm() {
  const [participation, setParticipation] = useState("individual");
  const [memberCount, setMemberCount] = useState(1);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState(null);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!REGISTRATION_OPEN) return;
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    if (values.website) return;
    const db = getSupabase();
    if (!db) {
      setMessage({ type: "error", text: "Registration is temporarily unavailable. Please try again later." });
      return;
    }
    const teamMembers = participation === "team"
      ? Array.from({ length: memberCount }, (_, index) => ({
          name: String(values[`member_name_${index}`] || "").trim(),
          grade: String(values[`member_grade_${index}`] || "").trim(),
        }))
      : [];
    setSending(true);
    setMessage(null);
    try {
      const { data, error } = await db.functions.invoke("submit-hackathon-registration", {
        body: {
          hackathon_slug: "build-beyond",
          full_name: values.full_name,
          grade_class: values.grade_class,
          contact_email: values.contact_email,
          participation_type: participation,
          project_idea: values.project_idea,
          project_category: values.project_category,
          team_name: values.team_name || null,
          team_members: teamMembers,
          team_leader_contact: values.team_leader_contact || null,
          previous_experience: values.previous_experience || null,
          planned_tools: values.planned_tools || null,
          additional_comments: values.additional_comments || null,
          website: values.website || "",
        },
      });
      if (error) {
        let detail = "We could not submit your registration. Please check your details and try again.";
        try { detail = (await error.context?.json())?.error || detail; } catch { /* use safe fallback */ }
        throw new Error(detail);
      }
      if (!data?.success) throw new Error(data?.error || "We could not submit your registration.");
      form.reset();
      setParticipation("individual");
      setMemberCount(1);
      setMessage({ type: "success", text: "Your BUILD BEYOND registration has been received. Organizers will review it and contact you using the email you provided." });
    } catch (error) {
      setMessage({ type: "error", text: error.message || "Registration failed. Please try again later." });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="event-form-wrap">
      <form className="event-registration-form build-beyond-form" onSubmit={submit}>
        <div className="event-form-heading"><span>BUILD BEYOND / REGISTRATION</span><b>YOUR DETAILS</b></div>
        <div className="event-form-grid">
          <label>Full name<input name="full_name" autoComplete="name" minLength={2} maxLength={120} required placeholder="Your full name" /></label>
          <label>Grade / class<input name="grade_class" maxLength={40} required placeholder="e.g. Grade 10A" /></label>
          <label className="event-form-full">School email or contact email<input name="contact_email" type="email" autoComplete="email" maxLength={254} required placeholder="you@example.com" /></label>
          <label>Project category<select name="project_category" required defaultValue=""><option value="" disabled>Select a category</option>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
        </div>
        <div className="event-form-divider"><span>HOW ARE YOU PARTICIPATING?</span></div>
        <div className="event-participation-options">
          <label><input type="radio" name="participation" value="individual" checked={participation === "individual"} onChange={() => setParticipation("individual")} /><span><b>Individual</b><small>I’m entering on my own</small></span></label>
          <label><input type="radio" name="participation" value="team" checked={participation === "team"} onChange={() => setParticipation("team")} /><span><b>Team</b><small>I’m entering with a team</small></span></label>
        </div>
        {participation === "team" && (
          <div className="event-form-grid build-beyond-team-fields">
            <label className="event-form-full">Team name<input name="team_name" required minLength={2} maxLength={100} placeholder="Your team name" /></label>
            <label className="event-form-full">Team leader's contact information<input name="team_leader_contact" required maxLength={254} placeholder="Email address or phone number" /></label>
            <div className="event-form-full">
              <div className="event-form-divider"><span>TEAM MEMBERS / NAMES + GRADES</span></div>
              <label>Number of team members<select value={memberCount} onChange={(event) => setMemberCount(Number(event.target.value))}>{[1,2,3,4,5,6,7,8].map((count) => <option key={count} value={count}>{count}</option>)}</select></label>
              <div className="build-beyond-team-member-list">
                {Array.from({ length: memberCount }, (_, index) => (
                  <label key={index}><span>Member {index + 1}{index === 0 ? " (team leader)" : ""}<input name={`member_name_${index}`} required minLength={2} maxLength={120} placeholder="Full name" /></span><span>Grade / class<input name={`member_grade_${index}`} required maxLength={40} placeholder="Grade 10A" /></span></label>
                ))}
              </div>
            </div>
          </div>
        )}
        <div className="event-form-divider"><span>WHAT DO YOU WANT TO BUILD?</span></div>
        <div className="event-form-grid">
          <label className="event-form-full">Project idea or proposed problem to solve<textarea name="project_idea" rows={4} minLength={10} maxLength={2000} required placeholder="What problem do you want to solve, or what idea do you want to bring to life?" /></label>
          <label className="event-form-full">Previous experience <span className="event-form-optional">OPTIONAL</span><textarea name="previous_experience" rows={2} maxLength={1000} placeholder="Anything you have built or learned before" /></label>
          <label className="event-form-full">Technologies or tools you plan to use <span className="event-form-optional">OPTIONAL</span><input name="planned_tools" maxLength={500} placeholder="e.g. Python, Arduino, React, CAD, or not sure yet" /></label>
          <label className="event-form-full">Additional comments <span className="event-form-optional">OPTIONAL</span><textarea name="additional_comments" rows={2} maxLength={1000} placeholder="Anything else organizers should know" /></label>
        </div>
        <div className="event-form-honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        {message && <p className="event-form-message" data-kind={message.type} role="status" aria-live="polite">{message.type === "success" ? "✓ " : "! "}{message.text}</p>}
        {REGISTRATION_OPEN ? (
          <button className="event-primary-button event-form-submit" type="submit" disabled={sending}>{sending ? "Submitting…" : "Submit registration"}</button>
        ) : (
          <button className="event-primary-button event-form-submit event-form-locked" type="button" disabled aria-disabled="true">Registration opening soon</button>
        )}
        <p className="event-form-privacy">No account or password is required. Registration details are visible only to authorized organizers.</p>
      </form>
    </div>
  );
}
