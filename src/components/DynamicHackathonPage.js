"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";

const categories = ["Hardware", "Software", "AI", "Electronics/IoT", "Robotics", "Other"];

function formatDate(value) {
  if (!value) return null;
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function eventStatus(event, now = Date.now()) {
  const opens = event.registration_opens_at ? new Date(event.registration_opens_at).getTime() : null;
  const closes = event.registration_closes_at ? new Date(event.registration_closes_at).getTime() : null;
  const starts = event.starts_at ? new Date(event.starts_at).getTime() : null;
  const ends = event.ends_at ? new Date(event.ends_at).getTime() : null;
  const deadline = event.submission_deadline ? new Date(event.submission_deadline).getTime() : null;
  const judging = event.judging_starts_at ? new Date(event.judging_starts_at).getTime() : null;
  const results = event.results_at ? new Date(event.results_at).getTime() : null;
  if (results && now >= results) return "Completed";
  if (judging && now >= judging && (!results || now < results)) return "Judging";
  if (deadline && now <= deadline && starts && now >= starts) return "Submissions Open";
  if (opens && now < opens) return "Upcoming";
  if (opens && now >= opens && (!closes || now <= closes)) return "Registration Open";
  if (closes && now > closes) return "Registration Closed";
  if (starts && now < starts) return "Upcoming";
  if (starts && now >= starts && (!ends || now <= ends)) return "In Progress";
  return "Dates pending";
}

export default function DynamicHackathonPage({ event, milestones = [] }) {
  const [teamPreference, setTeamPreference] = useState("individual");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState(null);
  const [refreshStatus] = useState(() => Date.now());
  const status = useMemo(() => eventStatus(event, refreshStatus), [event, refreshStatus]);
  const registrationOpen = status === "Registration Open";
  const configuredDates = [
    ["registration_opens_at", "Registration opens", "registration_open"],
    ["registration_closes_at", "Registration deadline", "registration_deadline"],
    ["starts_at", "Event starts", "event_start"],
    ["ends_at", "Event ends", "event_end"],
    ["submission_deadline", "Submission deadline", "submission_deadline"],
    ["judging_starts_at", "Judging begins", "judging"],
    ["results_at", "Results announced", "results"],
  ].filter(([field]) => event[field]).map(([field, title, kind]) => ({
    id: event.slug + "-" + field, title, kind, starts_at: event[field],
    description: "Published event date.",
  }));
  const timelineItems = [...configuredDates, ...milestones].sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());

  async function submit(eventObject) {
    eventObject.preventDefault();
    const form = eventObject.currentTarget;
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    if (values.website) return;
    const db = getSupabase();
    if (!db) {
      setMessage({ kind: "error", text: "Registration is temporarily unavailable. Please try again later." });
      return;
    }
    const teamMembers = teamPreference === "have_team"
      ? String(values.team_members || "").split(/\r?\n/).map((line) => {
          const parts = line.split(/\s+[—–-]\s+/);
          return { name: String(parts[0] || "").trim(), grade: String(parts.slice(1).join(" — ") || "").trim() };
        }).filter((member) => member.name || member.grade)
      : [];
    setSending(true);
    setMessage(null);
    try {
      const { data, error } = await db.functions.invoke("submit-event-registration", {
        body: {
          hackathon_slug: event.slug,
          full_name: values.full_name,
          grade_class: values.grade_class,
          contact_email: values.contact_email,
          project_category: values.project_category,
          project_idea: values.project_idea,
          team_preference: teamPreference,
          team_name: values.team_name || null,
          team_leader_contact: values.team_leader_contact || null,
          team_members: teamMembers,
          website: values.website || "",
        },
      });
      if (error) {
        let detail = "Your registration could not be submitted. Check your details and try again.";
        try { detail = (await error.context?.json())?.error || detail; } catch { /* keep safe fallback */ }
        throw new Error(detail);
      }
      if (!data?.success) throw new Error(data?.error || "Your registration could not be submitted.");
      form.reset();
      setTeamPreference("individual");
      setMessage({ kind: "success", text: "Your registration has been received. Authorized organizers will review it and contact you using the email you provided." });
    } catch (error) {
      setMessage({ kind: "error", text: error.message || "Registration failed. Please try again later." });
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="dynamic-event-page" id="main-content">
      <div className="dynamic-event-hero">
        <Link href="/#take-part" className="detail-back">← All hackathons</Link>
        <p className="section-kicker">STJHC / HACKATHON BRIEF</p>
        <span className="dynamic-event-status">{status}</span>
        <h1>{event.title}</h1>
        {event.tagline && <p className="dynamic-event-tagline">{event.tagline}</p>}
        <p className="dynamic-event-description">{event.description}</p>
        <div className="dynamic-event-facts">
          {event.starts_at && <div><span>STARTS</span><b>{formatDate(event.starts_at)}</b></div>}
          {event.ends_at && <div><span>ENDS</span><b>{formatDate(event.ends_at)}</b></div>}
          {event.eligibility && <div><span>ELIGIBILITY</span><b>{event.eligibility}</b></div>}
        </div>
      </div>

      <section className="dynamic-event-section">
        <p className="section-kicker">01 / THE CHALLENGE</p><h2>What will you <em>build?</em></h2>
        <p>{event.description}</p>
      </section>

      {event.rules && <section className="dynamic-event-section"><p className="section-kicker">02 / GUIDELINES</p><h2>Build responsibly. <em>Show your work.</em></h2><div className="dynamic-event-prose">{event.rules}</div></section>}
      {event.eligibility && <section className="dynamic-event-section"><p className="section-kicker">03 / ELIGIBILITY</p><h2>Who can <em>participate?</em></h2><p>{event.eligibility}</p></section>}
      {event.prize_summary && <section className="dynamic-event-section"><p className="section-kicker">04 / PRIZES</p><h2>What is <em>at stake?</em></h2><p>{event.prize_summary}</p></section>}
      {event.submission_requirements && <section className="dynamic-event-section"><p className="section-kicker">05 / SUBMISSION</p><h2>What to <em>submit.</em></h2><div className="dynamic-event-prose">{event.submission_requirements}</div></section>}

      <section className="dynamic-event-section">
        <p className="section-kicker">06 / TIMELINE</p><h2>Important <em>dates.</em></h2>
        {timelineItems.length ? <div className="dynamic-event-timeline">{timelineItems.map((item) => <article key={item.id}><span>{item.kind.replaceAll("_", " ")}</span><h3>{item.title}</h3><time>{formatDate(item.starts_at)}</time>{item.description && <p>{item.description}</p>}</article>)}</div> : <p>Confirmed dates will appear here when organizers publish them.</p>}
      </section>

      {event.faq && <section className="dynamic-event-section"><p className="section-kicker">07 / FAQ</p><h2>Good to <em>know.</em></h2><div className="dynamic-event-prose">{event.faq}</div></section>}

      <section className="dynamic-event-section dynamic-event-register" id="register">
        <p className="section-kicker">REGISTRATION / {event.slug.toUpperCase()}</p>
        <h2>{registrationOpen ? "Ready to take part?" : status + "."}</h2>
        {registrationOpen ? (
          <form className="event-registration-form" onSubmit={submit}>
            <div className="event-form-grid">
              <label>Full name<input name="full_name" minLength={2} maxLength={120} required /></label>
              <label>Grade / class<input name="grade_class" maxLength={40} required /></label>
              <label className="event-form-full">Contact email<input name="contact_email" type="email" maxLength={254} required /></label>
              <label>Project category<select name="project_category" required defaultValue=""><option value="" disabled>Select a category</option>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
            </div>
            <div className="event-form-divider"><span>TEAM PREFERENCE</span></div>
            <div className="event-participation-options">
              <label><input type="radio" name="team_preference" checked={teamPreference === "individual"} onChange={() => setTeamPreference("individual")} /><span><b>Individual</b><small>I want to work on my own</small></span></label>
              <label><input type="radio" name="team_preference" checked={teamPreference === "looking_for_team"} onChange={() => setTeamPreference("looking_for_team")} /><span><b>Looking for teammates</b><small>Organizers can coordinate privately</small></span></label>
              <label><input type="radio" name="team_preference" checked={teamPreference === "have_team"} onChange={() => setTeamPreference("have_team")} /><span><b>I have a team</b><small>I already have a team</small></span></label>
            </div>
            {teamPreference === "have_team" && <div className="event-form-grid"><label>Team name<input name="team_name" minLength={2} maxLength={100} required /></label><label>Team leader contact<input name="team_leader_contact" maxLength={254} required /></label><label className="event-form-full">Team members<textarea name="team_members" rows={3} maxLength={4000} placeholder="One member per line: Full name — Grade / class" required /></label></div>}
            <label className="dynamic-event-idea">Project idea or problem to solve<textarea name="project_idea" minLength={10} maxLength={2000} rows={4} required /></label>
            <div className="event-form-honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            {message && <p className="event-form-message" data-kind={message.kind} role="status">{message.text}</p>}
            <button className="event-primary-button event-form-submit" type="submit" disabled={sending}>{sending ? "Submitting…" : "Submit registration"}</button>
            <p className="event-form-privacy">Team preferences and contact details are visible only to authorized organizers. No public teammate directory is created.</p>
          </form>
        ) : (
          <p>Registration is not currently open. Check the published event dates above or contact the club at <a href="mailto:hackathon@stjohn.edu.et">hackathon@stjohn.edu.et</a>.</p>
        )}
      </section>
      <div className="records-back-links"><Link href="/calendar">Hackathon calendar ↗</Link><Link href="/winners">Winners archive ↗</Link><Link href="/">Back to homepage</Link></div>
    </main>
  );
}
