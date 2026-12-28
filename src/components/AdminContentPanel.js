"use client";

import { useCallback, useEffect, useState } from "react";
import { downloadCsv } from "@/lib/downloadCsv";

const sections = [
  ["announcements", "Announcements"],
  ["events", "Hackathons"],
  ["calendar", "Calendar"],
  ["winners", "Winners"],
];

const milestoneKinds = [
  ["registration_open", "Registration opens"],
  ["registration_deadline", "Registration deadline"],
  ["event_start", "Event starts"],
  ["submission_deadline", "Submission deadline"],
  ["judging", "Judging"],
  ["results", "Results announcement"],
  ["other", "Other"],
];

const emptyAnnouncement = { title: "", body: "", image_url: "", external_url: "", status: "draft" };
const emptyEvent = {
  title: "", slug: "", theme: "", tagline: "", description: "", eligibility: "", rules: "", submission_requirements: "", faq: "", prize_summary: "",
  starts_at: "", ends_at: "", registration_opens_at: "", registration_closes_at: "", submission_deadline: "",
  judging_starts_at: "", results_at: "", status: "draft",
};
const emptyMilestone = {
  hackathon_slug: "", hackathon_title: "", title: "", kind: "registration_deadline",
  starts_at: "", ends_at: "", description: "", status: "draft",
};
const emptyWinner = {
  hackathon_slug: "", hackathon_title: "", competition_date: "", place: "1",
  winner_name: "", project_name: "", project_image_url: "", project_url: "", status: "draft",
};

function slugify(value) {
  return String(value || "").toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);
}

function toDateInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function fromDateInput(value) {
  return value ? new Date(value).toISOString() : null;
}

function validOptionalUrl(value) {
  if (!value.trim()) return null;
  const parsed = new URL(value.trim());
  if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Use a valid https:// or http:// URL.");
  return parsed.href;
}

function formatDate(value) {
  if (!value) return "Date not set";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function StatusPill({ status }) {
  return <span className={"admin-application-status status-" + status}>{status}</span>;
}

export default function AdminContentPanel({ db, user }) {
  const [activeSection, setActiveSection] = useState("announcements");
  const [announcements, setAnnouncements] = useState([]);
  const [events, setEvents] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [winners, setWinners] = useState([]);
  const [eventRegistrations, setEventRegistrations] = useState([]);
  const [eventRegistrationSearch, setEventRegistrationSearch] = useState("");
  const [announcementForm, setAnnouncementForm] = useState(emptyAnnouncement);
  const [eventForm, setEventForm] = useState(emptyEvent);
  const [milestoneForm, setMilestoneForm] = useState(emptyMilestone);
  const [winnerForm, setWinnerForm] = useState(emptyWinner);
  const [editingAnnouncement, setEditingAnnouncement] = useState("");
  const [editingEvent, setEditingEvent] = useState("");
  const [editingMilestone, setEditingMilestone] = useState("");
  const [editingWinner, setEditingWinner] = useState("");
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!db) return;
    setLoading(true);
    const results = await Promise.all([
      db.from("announcements").select("*").order("created_at", { ascending: false }),
      db.from("hackathons").select("*").order("created_at", { ascending: false }),
      db.from("hackathon_milestones").select("*").order("starts_at", { ascending: true }),
      db.from("hackathon_winners").select("*").order("competition_date", { ascending: false }),
      db.from("hackathon_registrations").select("id,hackathon_slug,full_name,grade_class,contact_email,team_preference,participation_type,team_name,project_category,project_idea,status,created_at").neq("hackathon_slug", "build-beyond").order("created_at", { ascending: false }),
    ]);
    const labels = ["announcements", "hackathons", "calendar milestones", "winners", "managed event registrations"];
    const failed = results.findIndex((result) => result.error);
    if (failed >= 0) {
      setNotice({ kind: "error", text: "Could not load " + labels[failed] + ". Check organizer permissions and refresh." });
    } else {
      setAnnouncements(results[0].data || []);
      setEvents(results[1].data || []);
      setMilestones(results[2].data || []);
      setWinners(results[3].data || []);
      setEventRegistrations(results[4].data || []);
      setNotice(null);
    }
    setLoading(false);
  }, [db]);

  useEffect(() => { load(); }, [load]);

  const saveAnnouncement = async (event) => {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const payload = {
        title: announcementForm.title.trim(),
        body: announcementForm.body.trim(),
        image_url: validOptionalUrl(announcementForm.image_url),
        external_url: validOptionalUrl(announcementForm.external_url),
        status: announcementForm.status,
        updated_at: new Date().toISOString(),
        ...(announcementForm.status === "published" ? { published_at: new Date().toISOString() } : {}),
      };
      if (editingAnnouncement) {
        const { error } = await db.from("announcements").update(payload).eq("id", editingAnnouncement);
        if (error) throw error;
      } else {
        const { error } = await db.from("announcements").insert({ ...payload, created_by: user.id });
        if (error) throw error;
      }
      setAnnouncementForm(emptyAnnouncement);
      setEditingAnnouncement("");
      await load();
      setNotice({ kind: "success", text: "Announcement saved." });
    } catch (error) {
      setNotice({ kind: "error", text: error.message || "Announcement could not be saved." });
    }
    setSaving(false);
  };

  const saveEvent = async (event) => {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const slug = slugify(eventForm.slug || eventForm.title);
      if (!slug) throw new Error("Enter a valid event name or slug.");
      if (["build-beyond", "make-anything-useful"].includes(slug)) throw new Error("That URL is reserved for an existing featured hackathon.");
      const payload = {
        title: eventForm.title.trim(), slug, theme: eventForm.theme.trim(), tagline: eventForm.tagline.trim(),
        description: eventForm.description.trim(), eligibility: eventForm.eligibility.trim(), rules: eventForm.rules.trim(),
        submission_requirements: eventForm.submission_requirements.trim(), faq: eventForm.faq.trim(),
        prize_summary: eventForm.prize_summary.trim(),
        starts_at: fromDateInput(eventForm.starts_at), ends_at: fromDateInput(eventForm.ends_at),
        registration_opens_at: fromDateInput(eventForm.registration_opens_at),
        registration_closes_at: fromDateInput(eventForm.registration_closes_at),
        submission_deadline: fromDateInput(eventForm.submission_deadline),
        judging_starts_at: fromDateInput(eventForm.judging_starts_at),
        results_at: fromDateInput(eventForm.results_at),
        status: eventForm.status, updated_at: new Date().toISOString(),
      };
      if (editingEvent) {
        const { error } = await db.from("hackathons").update(payload).eq("id", editingEvent);
        if (error) throw error;
      } else {
        const { error } = await db.from("hackathons").insert({ ...payload, created_by: user.id });
        if (error) throw error;
      }
      setEventForm(emptyEvent);
      setEditingEvent("");
      await load();
      setNotice({ kind: "success", text: "Hackathon details saved." });
    } catch (error) {
      setNotice({ kind: "error", text: error.message || "Hackathon could not be saved." });
    }
    setSaving(false);
  };

  const saveMilestone = async (event) => {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const payload = {
        hackathon_slug: slugify(milestoneForm.hackathon_slug),
        hackathon_title: milestoneForm.hackathon_title.trim(),
        title: milestoneForm.title.trim(), kind: milestoneForm.kind,
        starts_at: fromDateInput(milestoneForm.starts_at), ends_at: fromDateInput(milestoneForm.ends_at),
        description: milestoneForm.description.trim(), status: milestoneForm.status, updated_at: new Date().toISOString(),
      };
      if (!payload.hackathon_slug) throw new Error("Enter the event slug.");
      if (editingMilestone) {
        const { error } = await db.from("hackathon_milestones").update(payload).eq("id", editingMilestone);
        if (error) throw error;
      } else {
        const { error } = await db.from("hackathon_milestones").insert({ ...payload, created_by: user.id });
        if (error) throw error;
      }
      setMilestoneForm(emptyMilestone);
      setEditingMilestone("");
      await load();
      setNotice({ kind: "success", text: "Calendar milestone saved." });
    } catch (error) {
      setNotice({ kind: "error", text: error.message || "Calendar milestone could not be saved." });
    }
    setSaving(false);
  };

  const saveWinner = async (event) => {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const payload = {
        hackathon_slug: slugify(winnerForm.hackathon_slug),
        hackathon_title: winnerForm.hackathon_title.trim(),
        competition_date: winnerForm.competition_date || null,
        place: Number(winnerForm.place),
        winner_name: winnerForm.winner_name.trim(),
        project_name: winnerForm.project_name.trim(),
        project_image_url: validOptionalUrl(winnerForm.project_image_url),
        project_url: validOptionalUrl(winnerForm.project_url),
        status: winnerForm.status, updated_at: new Date().toISOString(),
      };
      if (!payload.hackathon_slug) throw new Error("Enter the event slug.");
      if (!payload.competition_date) throw new Error("Enter the competition date before saving a winner.");
      if (editingWinner) {
        const { error } = await db.from("hackathon_winners").update(payload).eq("id", editingWinner);
        if (error) throw error;
      } else {
        const { error } = await db.from("hackathon_winners").insert({ ...payload, created_by: user.id });
        if (error) throw error;
      }
      setWinnerForm(emptyWinner);
      setEditingWinner("");
      await load();
      setNotice({ kind: "success", text: "Winner record saved." });
    } catch (error) {
      setNotice({ kind: "error", text: error.message || "Winner record could not be saved." });
    }
    setSaving(false);
  };

  const changeStatus = async (table, row, status) => {
    setSaving(true);
    const payload = table === "hackathon_registrations" ? { status } : { status, updated_at: new Date().toISOString() };
    if (table === "announcements" && status === "published") payload.published_at = new Date().toISOString();
    const { error } = await db.from(table).update(payload).eq("id", row.id);
    setSaving(false);
    if (error) {
      setNotice({ kind: "error", text: "Status update failed. " + error.message });
      return;
    }
    await load();
    setNotice({ kind: "success", text: "Publication status updated." });
  };

  const remove = async (table, row, label) => {
    if (!window.confirm("Delete " + label + "? This cannot be undone.")) return;
    setSaving(true);
    const { error } = await db.from(table).delete().eq("id", row.id);
    setSaving(false);
    if (error) {
      setNotice({ kind: "error", text: "Delete failed. " + error.message });
      return;
    }
    await load();
    setNotice({ kind: "success", text: label + " deleted." });
  };

  const editAnnouncement = (row) => {
    setAnnouncementForm({ title: row.title, body: row.body, image_url: row.image_url || "", external_url: row.external_url || "", status: row.status });
    setEditingAnnouncement(row.id);
    setActiveSection("announcements");
  };
  const editEvent = (row) => {
    setEventForm({
      title: row.title || "", slug: row.slug || "", theme: row.theme || "", tagline: row.tagline || "",
      description: row.description || "", eligibility: row.eligibility || "", rules: row.rules || "",
      submission_requirements: row.submission_requirements || "", faq: row.faq || "",
      prize_summary: row.prize_summary || "", status: row.status || "draft",
      starts_at: toDateInput(row.starts_at), ends_at: toDateInput(row.ends_at),
      registration_opens_at: toDateInput(row.registration_opens_at), registration_closes_at: toDateInput(row.registration_closes_at),
      submission_deadline: toDateInput(row.submission_deadline), judging_starts_at: toDateInput(row.judging_starts_at), results_at: toDateInput(row.results_at),
    });
    setEditingEvent(row.id);
    setActiveSection("events");
  };
  const editMilestone = (row) => {
    setMilestoneForm({
      hackathon_slug: row.hackathon_slug, hackathon_title: row.hackathon_title, title: row.title, kind: row.kind,
      starts_at: toDateInput(row.starts_at), ends_at: toDateInput(row.ends_at), description: row.description || "", status: row.status,
    });
    setEditingMilestone(row.id);
    setActiveSection("calendar");
  };
  const editWinner = (row) => {
    setWinnerForm({
      hackathon_slug: row.hackathon_slug, hackathon_title: row.hackathon_title, competition_date: row.competition_date || "",
      place: String(row.place), winner_name: row.winner_name, project_name: row.project_name,
      project_image_url: row.project_image_url || "", project_url: row.project_url || "", status: row.status,
    });
    setEditingWinner(row.id);
    setActiveSection("winners");
  };

  const statusActions = (table, row) => (
    <div className="admin-project-actions">
      {row.status !== "published" && <button type="button" className="admin-action admin-project-approve" disabled={saving} onClick={() => changeStatus(table, row, "published")}>Publish</button>}
      {row.status === "published" && <button type="button" className="admin-action" disabled={saving} onClick={() => changeStatus(table, row, "draft")}>Unpublish</button>}
      {row.status !== "archived" && <button type="button" className="admin-action" disabled={saving} onClick={() => changeStatus(table, row, "archived")}>Archive</button>}
      {row.status === "archived" && <button type="button" className="admin-action" disabled={saving} onClick={() => changeStatus(table, row, "draft")}>Restore</button>}
    </div>
  );

  return (
    <section className="admin-panel admin-publishing-panel" role="tabpanel">
      <div className="admin-projects-heading">
        <div><p className="section-kicker">CLUB CONTENT / PUBLISHING</p><h2>Manage the public site.</h2><p>Create announcements, maintain event details, add calendar dates, and publish verified results.</p></div>
        <button type="button" className="admin-action" onClick={load} disabled={loading}>{loading ? "Refreshing…" : "Refresh"}</button>
      </div>
      <div className="admin-tabs admin-content-tabs" role="tablist" aria-label="Publishing tools">
        {sections.map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={activeSection === id} className={activeSection === id ? "is-active" : ""} onClick={() => setActiveSection(id)}>{label}</button>)}
      </div>
      {notice && <p className={"admin-project-message " + notice.kind} role="status">{notice.text}</p>}

      {activeSection === "announcements" && <div className="admin-content-layout">
        <form className="admin-content-form" onSubmit={saveAnnouncement}>
          <h3>{editingAnnouncement ? "Edit announcement" : "New announcement"}</h3>
          <label>Title<input value={announcementForm.title} minLength={2} maxLength={120} onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })} required /></label>
          <label>Short description<textarea value={announcementForm.body} rows={4} maxLength={1200} onChange={(e) => setAnnouncementForm({ ...announcementForm, body: e.target.value })} required /></label>
          <label>Image URL <span className="admin-form-optional">OPTIONAL</span><input type="url" value={announcementForm.image_url} onChange={(e) => setAnnouncementForm({ ...announcementForm, image_url: e.target.value })} placeholder="https://…" /></label>
          <label>External link <span className="admin-form-optional">OPTIONAL</span><input type="url" value={announcementForm.external_url} onChange={(e) => setAnnouncementForm({ ...announcementForm, external_url: e.target.value })} placeholder="https://…" /></label>
          <label>Publication state<select value={announcementForm.status} onChange={(e) => setAnnouncementForm({ ...announcementForm, status: e.target.value })}><option value="draft">Draft</option><option value="published">Published now</option></select></label>
          <div className="admin-project-actions"><button className="admin-action admin-project-approve" type="submit" disabled={saving}>{saving ? "Saving…" : editingAnnouncement ? "Save changes" : "Create announcement"}</button>{editingAnnouncement && <button className="admin-action" type="button" onClick={() => { setEditingAnnouncement(""); setAnnouncementForm(emptyAnnouncement); }}>Cancel edit</button>}</div>
        </form>
        <div className="admin-content-list"><h3>Announcements ({announcements.length})</h3>
          {announcements.length === 0 ? <p className="admin-empty">No announcements created yet.</p> : announcements.map((row) => <article className="admin-content-card" key={row.id}>
            <div className="admin-application-card-top"><StatusPill status={row.status} /><time>{formatDate(row.published_at)}</time></div><h4>{row.title}</h4><p>{row.body}</p>
            {row.image_url && <a href={row.image_url} target="_blank" rel="noopener noreferrer">View image ↗</a>}
            <div className="admin-project-actions"><button className="admin-action" type="button" onClick={() => editAnnouncement(row)}>Edit</button>{statusActions("announcements", row)}<button className="admin-action admin-project-delete" type="button" disabled={saving} onClick={() => remove("announcements", row, "this announcement")}>Delete</button></div>
          </article>)}
        </div>
      </div>}

      {activeSection === "events" && <div className="admin-content-layout">
        <form className="admin-content-form" onSubmit={saveEvent}>
          <h3>{editingEvent ? "Edit hackathon" : "Create hackathon"}</h3>
          <label>Event name<input value={eventForm.title} minLength={2} maxLength={120} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} required /></label>
          <label>URL slug<input value={eventForm.slug} maxLength={100} onChange={(e) => setEventForm({ ...eventForm, slug: slugify(e.target.value) })} placeholder="event-name" /></label>
          <label>Tagline<input value={eventForm.tagline} maxLength={180} onChange={(e) => setEventForm({ ...eventForm, tagline: e.target.value })} /></label>
          <label>Theme / category<input value={eventForm.theme} maxLength={100} onChange={(e) => setEventForm({ ...eventForm, theme: e.target.value })} /></label>
          <label>Description<textarea rows={3} maxLength={1200} value={eventForm.description} onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })} required /></label>
          <label>Eligibility<textarea rows={2} maxLength={500} value={eventForm.eligibility} onChange={(e) => setEventForm({ ...eventForm, eligibility: e.target.value })} /></label>
          <label>Guidelines / rules<textarea rows={4} maxLength={5000} value={eventForm.rules} onChange={(e) => setEventForm({ ...eventForm, rules: e.target.value })} /></label>
          <label>Submission requirements<textarea rows={3} maxLength={3000} value={eventForm.submission_requirements} onChange={(e) => setEventForm({ ...eventForm, submission_requirements: e.target.value })} /></label>
          <label>FAQ<textarea rows={3} maxLength={3000} value={eventForm.faq} onChange={(e) => setEventForm({ ...eventForm, faq: e.target.value })} /></label>
          <label>Prize information<input value={eventForm.prize_summary} maxLength={500} onChange={(e) => setEventForm({ ...eventForm, prize_summary: e.target.value })} placeholder="Leave blank if there is no confirmed prize." /></label>
          <div className="admin-content-date-grid">
            {[["starts_at","Event starts"],["ends_at","Event ends"],["registration_opens_at","Registration opens"],["registration_closes_at","Registration deadline"],["submission_deadline","Submission deadline"],["judging_starts_at","Judging starts"],["results_at","Results announcement"]].map(([name,label]) => <label key={name}>{label}<input type="datetime-local" value={eventForm[name]} onChange={(e) => setEventForm({ ...eventForm, [name]: e.target.value })} /></label>)}
          </div>
          <label>Publication state<select value={eventForm.status} onChange={(e) => setEventForm({ ...eventForm, status: e.target.value })}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
          <div className="admin-project-actions"><button className="admin-action admin-project-approve" type="submit" disabled={saving}>{saving ? "Saving…" : editingEvent ? "Save changes" : "Create hackathon"}</button>{editingEvent && <button className="admin-action" type="button" onClick={() => { setEditingEvent(""); setEventForm(emptyEvent); }}>Cancel edit</button>}</div>
        </form>
        <div className="admin-content-list"><h3>Hackathons ({events.length})</h3>
          {events.length === 0 ? <p className="admin-empty">No database-managed hackathons yet. Existing featured events remain separate and unchanged.</p> : events.map((row) => <article className="admin-content-card" key={row.id}>
            <div className="admin-application-card-top"><StatusPill status={row.status} /><time>{formatDate(row.starts_at)}</time></div><h4>{row.title}</h4><p>{row.tagline || row.description}</p><p className="admin-note">/{row.slug || "slug missing"} · {row.prize_summary || "No prize information set"}</p>
            <div className="admin-project-actions"><button className="admin-action" type="button" onClick={() => editEvent(row)}>Edit</button>{statusActions("hackathons", row)}<button className="admin-action admin-project-delete" type="button" disabled={saving} onClick={() => remove("hackathons", row, "this hackathon")}>Delete</button></div>
          </article>)}
        </div>
        <div className="admin-content-list admin-managed-registrations"><div className="admin-heading-actions"><h3>Registrations for managed events ({eventRegistrations.length})</h3><button type="button" className="admin-action" disabled={!eventRegistrations.length} onClick={() => downloadCsv(eventRegistrations, [{key:"created_at",label:"Submitted"},{key:"hackathon_slug",label:"Event"},{key:"full_name",label:"Name"},{key:"contact_email",label:"Email"},{key:"grade_class",label:"Grade / class"},{key:"participation_type",label:"Participation"},{key:"team_preference",label:"Team preference"},{key:"team_name",label:"Team"},{key:"project_category",label:"Category"},{key:"project_idea",label:"Project idea"},{key:"status",label:"Status"}], "managed-event-registrations.csv")}>Export CSV</button></div>
          <input className="admin-search" type="search" placeholder="Search event, student, team, or email…" aria-label="Search managed event registrations" value={eventRegistrationSearch} onChange={(e) => setEventRegistrationSearch(e.target.value)} />
          {eventRegistrations.filter((row) => !eventRegistrationSearch.trim() || [row.hackathon_slug,row.full_name,row.contact_email,row.grade_class,row.team_name,row.project_idea].join(" ").toLowerCase().includes(eventRegistrationSearch.trim().toLowerCase())).length === 0 ? <p className="admin-empty">No registrations have been received for database-managed events.</p> : eventRegistrations.filter((row) => !eventRegistrationSearch.trim() || [row.hackathon_slug,row.full_name,row.contact_email,row.grade_class,row.team_name,row.project_idea].join(" ").toLowerCase().includes(eventRegistrationSearch.trim().toLowerCase())).map((row) => <article className="admin-content-card" key={row.id}>
            <div className="admin-application-card-top"><StatusPill status={row.status} /><time>{formatDate(row.created_at)}</time></div>
            <p className="section-kicker">{row.hackathon_slug}</p><h4>{row.full_name}</h4><a href={"mailto:" + row.contact_email}>{row.contact_email}</a>
            <p>{row.grade_class} · {row.project_category}</p>
            <p>{row.team_preference === "looking_for_team" ? "Looking for teammates" : row.participation_type === "team" ? "Already has a team: " + (row.team_name || "Team name not provided") : "Individual participant"}</p>
            <p>{row.project_idea}</p>
            <label className="admin-application-status-control">APPLICATION STATUS
              <select value={row.status} onChange={(e) => changeStatus("hackathon_registrations", row, e.target.value)} disabled={saving}>
                <option value="new">New</option><option value="reviewing">Reviewing</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
              </select>
            </label>
          </article>)}
          <p className="admin-note">These records belong to database-managed events only. BUILD BEYOND and the previous AI hackathon remain in their separate review tabs.</p>
        </div>
      </div>}

      {activeSection === "calendar" && <div className="admin-content-layout">
        <form className="admin-content-form" onSubmit={saveMilestone}>
          <h3>{editingMilestone ? "Edit calendar item" : "Add calendar item"}</h3>
          <label>Hackathon name<input value={milestoneForm.hackathon_title} minLength={2} maxLength={120} onChange={(e) => setMilestoneForm({ ...milestoneForm, hackathon_title: e.target.value })} required /></label>
          <label>Hackathon slug<input value={milestoneForm.hackathon_slug} maxLength={100} onChange={(e) => setMilestoneForm({ ...milestoneForm, hackathon_slug: slugify(e.target.value) })} required /></label>
          <label>Milestone title<input value={milestoneForm.title} minLength={2} maxLength={120} onChange={(e) => setMilestoneForm({ ...milestoneForm, title: e.target.value })} required /></label>
          <label>Milestone type<select value={milestoneForm.kind} onChange={(e) => setMilestoneForm({ ...milestoneForm, kind: e.target.value })}>{milestoneKinds.map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>Starts at<input type="datetime-local" value={milestoneForm.starts_at} onChange={(e) => setMilestoneForm({ ...milestoneForm, starts_at: e.target.value })} required /></label>
          <label>Ends at <span className="admin-form-optional">OPTIONAL</span><input type="datetime-local" value={milestoneForm.ends_at} onChange={(e) => setMilestoneForm({ ...milestoneForm, ends_at: e.target.value })} /></label>
          <label>Description<textarea rows={2} maxLength={600} value={milestoneForm.description} onChange={(e) => setMilestoneForm({ ...milestoneForm, description: e.target.value })} /></label>
          <label>Publication state<select value={milestoneForm.status} onChange={(e) => setMilestoneForm({ ...milestoneForm, status: e.target.value })}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
          <div className="admin-project-actions"><button className="admin-action admin-project-approve" type="submit" disabled={saving}>{saving ? "Saving…" : editingMilestone ? "Save changes" : "Add calendar item"}</button>{editingMilestone && <button className="admin-action" type="button" onClick={() => { setEditingMilestone(""); setMilestoneForm(emptyMilestone); }}>Cancel edit</button>}</div>
        </form>
        <div className="admin-content-list"><h3>Calendar ({milestones.length})</h3>
          {milestones.length === 0 ? <p className="admin-empty">No calendar dates have been added.</p> : milestones.map((row) => <article className="admin-content-card" key={row.id}>
            <div className="admin-application-card-top"><StatusPill status={row.status} /><time>{formatDate(row.starts_at)}</time></div><p className="section-kicker">{row.hackathon_title}</p><h4>{row.title}</h4><p>{row.description}</p>
            <div className="admin-project-actions"><button className="admin-action" type="button" onClick={() => editMilestone(row)}>Edit</button>{statusActions("hackathon_milestones", row)}<button className="admin-action admin-project-delete" type="button" disabled={saving} onClick={() => remove("hackathon_milestones", row, "this calendar item")}>Delete</button></div>
          </article>)}
        </div>
      </div>}

      {activeSection === "winners" && <div className="admin-content-layout">
        <form className="admin-content-form" onSubmit={saveWinner}>
          <h3>{editingWinner ? "Edit winner" : "Add winner"}</h3>
          <label>Hackathon name<input value={winnerForm.hackathon_title} maxLength={120} onChange={(e) => setWinnerForm({ ...winnerForm, hackathon_title: e.target.value })} required /></label>
          <label>Hackathon slug<input value={winnerForm.hackathon_slug} maxLength={100} onChange={(e) => setWinnerForm({ ...winnerForm, hackathon_slug: slugify(e.target.value) })} required /></label>
          <label>Competition date<input type="date" required value={winnerForm.competition_date} onChange={(e) => setWinnerForm({ ...winnerForm, competition_date: e.target.value })} /></label>
          <label>Place<select value={winnerForm.place} onChange={(e) => setWinnerForm({ ...winnerForm, place: e.target.value })}><option value="1">1st place</option><option value="2">2nd place</option><option value="3">3rd place</option></select></label>
          <label>Winner name<input value={winnerForm.winner_name} minLength={2} maxLength={120} onChange={(e) => setWinnerForm({ ...winnerForm, winner_name: e.target.value })} required /></label>
          <label>Winning project<input value={winnerForm.project_name} minLength={2} maxLength={120} onChange={(e) => setWinnerForm({ ...winnerForm, project_name: e.target.value })} required /></label>
          <label>Project image URL <span className="admin-form-optional">OPTIONAL</span><input type="url" value={winnerForm.project_image_url} onChange={(e) => setWinnerForm({ ...winnerForm, project_image_url: e.target.value })} placeholder="https://…" /></label>
          <label>Project URL <span className="admin-form-optional">OPTIONAL</span><input type="url" value={winnerForm.project_url} onChange={(e) => setWinnerForm({ ...winnerForm, project_url: e.target.value })} placeholder="https://…" /></label>
          <label>Publication state<select value={winnerForm.status} onChange={(e) => setWinnerForm({ ...winnerForm, status: e.target.value })}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
          <div className="admin-project-actions"><button className="admin-action admin-project-approve" type="submit" disabled={saving}>{saving ? "Saving…" : editingWinner ? "Save changes" : "Add winner"}</button>{editingWinner && <button className="admin-action" type="button" onClick={() => { setEditingWinner(""); setWinnerForm(emptyWinner); }}>Cancel edit</button>}</div>
        </form>
        <div className="admin-content-list"><h3>Winners archive ({winners.length})</h3>
          {winners.length === 0 ? <p className="admin-empty">No winners have been recorded. Add results only after they are confirmed.</p> : winners.map((row) => <article className="admin-content-card" key={row.id}>
            <div className="admin-application-card-top"><StatusPill status={row.status} /><time>{row.competition_date || "Date not set"}</time></div><p className="section-kicker">{row.hackathon_title} · PLACE {row.place}</p><h4>{row.winner_name}</h4><p>{row.project_name}</p>
            <div className="admin-project-actions"><button className="admin-action" type="button" onClick={() => editWinner(row)}>Edit</button>{statusActions("hackathon_winners", row)}<button className="admin-action admin-project-delete" type="button" disabled={saving} onClick={() => remove("hackathon_winners", row, "this winner record")}>Delete</button></div>
          </article>)}
        </div>
      </div>}
    </section>
  );
}
