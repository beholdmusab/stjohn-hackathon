"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabaseAdmin } from "@/lib/supabase";
import BrandMark from "./BrandMark";

const registrationStatuses = ["new", "reviewed", "accepted", "declined"];

function hasOrganizerRole(user) {
  return ["organizer", "admin"].includes(user?.app_metadata?.role);
}

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value));
}

function ProjectStatus({ status }) {
  const label = status === "approved" ? "Approved" : status === "rejected" ? "Rejected" : "Pending";
  return <span className={"admin-project-status status-" + status}>{label}</span>;
}

export default function AdminPortal() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState(null);
  const [user, setUser] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState("");
  const [projectSearch, setProjectSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("pending");
  const [activeTab, setActiveTab] = useState("projects");
  const [editingProject, setEditingProject] = useState(null);
  const [projectMessage, setProjectMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busyProjectId, setBusyProjectId] = useState("");

  const db = getSupabaseAdmin();

  useEffect(() => {
    if (!db) return;
    db.auth.getSession().then(({ data }) => {
      const found = data?.session?.user;
      if (hasOrganizerRole(found)) {
        setUser(found);
      } else if (found) {
        db.auth.signOut();
      }
    });
  }, [db]);

  const loadAdminData = async () => {
    if (!db) return;
    setLoading(true);
    const [registrationResult, projectResult] = await Promise.all([
      db.from("member_registrations")
        .select("id,full_name,email,grade,interests,created_at,status")
        .order("created_at", { ascending: false }),
      db.from("student_projects")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);
    if (!registrationResult.error) setRegistrations(registrationResult.data || []);
    if (projectResult.error) {
      setProjectMessage({ kind: "error", text: "Could not load project submissions. Check the organizer permissions and try refreshing." });
    } else {
      setProjects(projectResult.data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user) loadAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const login = async (event) => {
    event.preventDefault();
    if (!db) {
      setMessage({ text: "Organizer access is temporarily unavailable.", kind: "error" });
      return;
    }
    setLoading(true);
    const { data, error } = await db.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      setMessage({ text: error.message, kind: "error" });
      return;
    }
    const signedInUser = data.user;
    if (!hasOrganizerRole(signedInUser)) {
      await db.auth.signOut();
      setMessage({ text: "This account does not have organizer access.", kind: "error" });
      return;
    }
    setUser(signedInUser);
    setMessage(null);
  };

  const signOut = async () => {
    await db?.auth.signOut();
    setUser(null);
    setRegistrations([]);
    setProjects([]);
  };

  const updateRegistrationStatus = async (id, status) => {
    const { error } = await db.from("member_registrations").update({ status }).eq("id", id);
    if (error) {
      setMessage({ kind: "error", text: "Could not update that registration." });
      return;
    }
    setRegistrations((rows) => rows.map((row) => row.id === id ? { ...row, status } : row));
  };

  const updateProjectStatus = async (project, status) => {
    setBusyProjectId(project.id);
    setProjectMessage(null);
    const { data, error } = await db
      .from("student_projects")
      .update({ status })
      .eq("id", project.id)
      .select("*")
      .single();
    setBusyProjectId("");
    if (error) {
      setProjectMessage({ kind: "error", text: "That status change was not saved. Please try again." });
      return;
    }
    setProjects((rows) => rows.map((row) => row.id === project.id ? data : row));
    setProjectMessage({
      kind: "success",
      text: status === "approved"
        ? "Project approved. It is now eligible for the public homepage showcase."
        : status === "rejected"
          ? "Project rejected and hidden from the public showcase."
          : "Project returned to pending review.",
    });
  };

  const saveProjectEdit = async (event) => {
    event.preventDefault();
    if (!editingProject) return;
    setBusyProjectId(editingProject.id);
    setProjectMessage(null);
    const payload = {
      project_name: editingProject.project_name.trim(),
      student_name: editingProject.student_name.trim(),
      description: editingProject.description.trim(),
      live_url: editingProject.live_url.trim(),
      github_url: editingProject.github_url.trim() || null,
      readme_url: editingProject.readme_url.trim() || null,
      documentation_url: editingProject.documentation_url.trim() || null,
      technologies: editingProject.technologies.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 12),
    };
    const { data, error } = await db
      .from("student_projects")
      .update(payload)
      .eq("id", editingProject.id)
      .select("*")
      .single();
    setBusyProjectId("");
    if (error) {
      setProjectMessage({ kind: "error", text: "The project details could not be saved. Check the URLs and try again." });
      return;
    }
    setProjects((rows) => rows.map((row) => row.id === data.id ? data : row));
    setEditingProject(null);
    setProjectMessage({ kind: "success", text: "Project information updated." });
  };

  const deleteProject = async (project) => {
    if (!window.confirm("Delete “" + project.project_name + "” and remove its uploaded files? This cannot be undone.")) return;
    setBusyProjectId(project.id);
    setProjectMessage(null);
    const { error } = await db.from("student_projects").delete().eq("id", project.id);
    if (error) {
      setBusyProjectId("");
      setProjectMessage({ kind: "error", text: "The project could not be deleted." });
      return;
    }
    setProjects((rows) => rows.filter((row) => row.id !== project.id));
    const coverResult = await db.storage.from("student-project-covers").remove([project.cover_image_path]);
    const documentPaths = [project.readme_file_path, project.documentation_path].filter(Boolean);
    const docsResult = documentPaths.length
      ? await db.storage.from("student-project-documents").remove(documentPaths)
      : { error: null };
    setBusyProjectId("");
    setProjectMessage(
      coverResult.error || docsResult.error
        ? { kind: "error", text: "The submission was deleted, but one uploaded file could not be cleaned up." }
        : { kind: "success", text: "Project and uploaded files deleted." }
    );
  };

  const openDocument = async (path) => {
    const newTab = window.open("about:blank", "_blank");
    if (newTab) newTab.opener = null;
    const { data, error } = await db.storage.from("student-project-documents").createSignedUrl(path, 3600);
    if (error || !data?.signedUrl) {
      if (newTab) newTab.close();
      setProjectMessage({ kind: "error", text: "That document could not be opened." });
      return;
    }
    if (newTab) newTab.location.href = data.signedUrl;
    else window.location.assign(data.signedUrl);
  };

  const filteredRegistrations = registrations.filter((row) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;
    return [row.full_name, row.email, row.grade].some((value) => String(value).toLowerCase().includes(query));
  });

  const filteredProjects = projects.filter((project) => {
    const matchesStatus = projectFilter === "all" || project.status === projectFilter;
    const query = projectSearch.trim().toLowerCase();
    const matchesSearch = !query || [project.project_name, project.student_name, project.description]
      .some((value) => String(value || "").toLowerCase().includes(query));
    return matchesStatus && matchesSearch;
  });

  const projectCounts = {
    pending: projects.filter((row) => row.status === "pending").length,
    approved: projects.filter((row) => row.status === "approved").length,
    rejected: projects.filter((row) => row.status === "rejected").length,
  };

  return (
    <main className="admin-main">
      {!user ? (
        <section className="admin-panel admin-login">
          <p className="section-kicker">STJHC / ORGANIZER PORTAL</p>
          <h1>Sign in to manage club submissions.</h1>
          <p>Only designated organizers can review student projects and registrations.</p>
          {message && <div className="auth-message" data-kind={message.kind} role="status">{message.text}</div>}
          <form id="admin-login-form" onSubmit={login}>
            <label htmlFor="admin-email">Organizer email</label>
            <input id="admin-email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <label htmlFor="admin-password">Password</label>
            <input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <button className="account-submit" type="submit" disabled={loading}>{loading ? "Opening…" : <>Open portal <span>↗</span></>}</button>
          </form>
          <p className="admin-note"><Link href="/">← Back to public website</Link></p>
        </section>
      ) : (
        <>
          <div className="admin-topline">
            <div>
              <p className="section-kicker">STJHC / PRIVATE PORTAL</p>
              <h1 className="admin-title">Community dashboard.</h1>
              <p>Review public project submissions and manage club registrations.</p>
            </div>
            <button className="admin-action" id="admin-signout" type="button" onClick={signOut}>Sign out</button>
          </div>

          <div className="admin-tabs" role="tablist" aria-label="Organizer dashboard sections">
            <button type="button" role="tab" aria-selected={activeTab === "projects"} className={activeTab === "projects" ? "is-active" : ""} onClick={() => setActiveTab("projects")}>
              Project submissions <b>{projectCounts.pending}</b>
            </button>
            <button type="button" role="tab" aria-selected={activeTab === "registrations"} className={activeTab === "registrations" ? "is-active" : ""} onClick={() => setActiveTab("registrations")}>
              Member registrations
            </button>
          </div>

          {activeTab === "projects" ? (
            <section className="admin-panel admin-projects-panel" role="tabpanel">
              <div className="admin-projects-heading">
                <div>
                  <p className="section-kicker">MADE HERE / SHARED HERE</p>
                  <h2>Project review.</h2>
                  <p>Approve a project to add it to the existing public homepage slideshow.</p>
                </div>
                <button type="button" className="admin-action" onClick={loadAdminData} disabled={loading}>{loading ? "Refreshing…" : "Refresh"}</button>
              </div>
              <div className="admin-project-filters" aria-label="Filter project submissions">
                {["pending", "approved", "rejected", "all"].map((status) => (
                  <button type="button" key={status} className={projectFilter === status ? "is-active" : ""} aria-pressed={projectFilter === status} onClick={() => setProjectFilter(status)}>
                    {status === "all" ? "All" : status.charAt(0).toUpperCase() + status.slice(1)}
                    {status !== "all" && <b>{projectCounts[status]}</b>}
                  </button>
                ))}
                <input className="admin-search" type="search" placeholder="Search project or student…" aria-label="Search project submissions" value={projectSearch} onChange={(event) => setProjectSearch(event.target.value)} />
              </div>
              {projectMessage && <p className={"admin-project-message " + projectMessage.kind} role="status">{projectMessage.text}</p>}
              <div className="admin-project-list">
                {filteredProjects.length === 0 ? (
                  <p className="admin-empty">{loading ? "Loading project submissions…" : "No projects in this view."}</p>
                ) : filteredProjects.map((project) => (
                  <article className="admin-project-card" key={project.id}>
                    <img className="admin-project-cover" src={project.cover_image_url} alt={"Cover for " + project.project_name} />
                    <div className="admin-project-content">
                      <div className="admin-project-meta">
                        <ProjectStatus status={project.status} />
                        <time>{formatDate(project.created_at)}</time>
                      </div>
                      {editingProject?.id === project.id ? (
                        <form className="admin-project-edit" onSubmit={saveProjectEdit}>
                          <label>Project name<input value={editingProject.project_name} maxLength={100} onChange={(event) => setEditingProject({ ...editingProject, project_name: event.target.value })} required /></label>
                          <label>Student name<input value={editingProject.student_name} maxLength={100} onChange={(event) => setEditingProject({ ...editingProject, student_name: event.target.value })} required /></label>
                          <label>Description<textarea value={editingProject.description} maxLength={250} onChange={(event) => setEditingProject({ ...editingProject, description: event.target.value })} required /></label>
                          <label>Live project URL<input type="url" value={editingProject.live_url} onChange={(event) => setEditingProject({ ...editingProject, live_url: event.target.value })} required /></label>
                          <label>GitHub URL<input type="url" value={editingProject.github_url || ""} onChange={(event) => setEditingProject({ ...editingProject, github_url: event.target.value })} /></label>
                          <label>README URL<input type="url" value={editingProject.readme_url || ""} onChange={(event) => setEditingProject({ ...editingProject, readme_url: event.target.value })} /></label>
                          <label>Documentation URL<input type="url" value={editingProject.documentation_url || ""} onChange={(event) => setEditingProject({ ...editingProject, documentation_url: event.target.value })} /></label>
                          <label>Technologies<input value={Array.isArray(editingProject.technologies) ? editingProject.technologies.join(", ") : editingProject.technologies} onChange={(event) => setEditingProject({ ...editingProject, technologies: event.target.value })} /></label>
                          <div className="admin-project-actions">
                            <button className="admin-action admin-project-approve" type="submit" disabled={busyProjectId === project.id}>{busyProjectId === project.id ? "Saving…" : "Save changes"}</button>
                            <button className="admin-action" type="button" onClick={() => setEditingProject(null)}>Cancel</button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <h3>{project.project_name}</h3>
                          <p className="admin-project-author">By {project.student_name}</p>
                          <p className="admin-project-description">{project.description}</p>
                          {project.technologies?.length > 0 && <div className="admin-project-tags">{project.technologies.map((tag) => <span key={tag}>{tag}</span>)}</div>}
                          <div className="admin-project-links">
                            <a href={project.live_url} target="_blank" rel="noopener noreferrer">Live project ↗</a>
                            {project.github_url && <a href={project.github_url} target="_blank" rel="noopener noreferrer">GitHub ↗</a>}
                            {project.readme_url && <a href={project.readme_url} target="_blank" rel="noopener noreferrer">README ↗</a>}
                            {project.readme_file_path && <button type="button" onClick={() => openDocument(project.readme_file_path)}>README file ↗</button>}
                            {project.documentation_url && <a href={project.documentation_url} target="_blank" rel="noopener noreferrer">Documentation ↗</a>}
                            {project.documentation_path && <button type="button" onClick={() => openDocument(project.documentation_path)}>Documentation file ↗</button>}
                          </div>
                          <div className="admin-project-actions">
                            {project.status !== "approved" && <button className="admin-action admin-project-approve" type="button" disabled={busyProjectId === project.id} onClick={() => updateProjectStatus(project, "approved")}>Approve</button>}
                            {project.status === "pending" && <button className="admin-action admin-project-reject" type="button" disabled={busyProjectId === project.id} onClick={() => updateProjectStatus(project, "rejected")}>Reject</button>}
                            {project.status === "approved" && <button className="admin-action admin-project-remove" type="button" disabled={busyProjectId === project.id} onClick={() => updateProjectStatus(project, "rejected")}>Remove from showcase</button>}
                            {project.status === "rejected" && <button className="admin-action" type="button" disabled={busyProjectId === project.id} onClick={() => updateProjectStatus(project, "pending")}>Return to pending</button>}
                            <button className="admin-action" type="button" onClick={() => setEditingProject({ ...project, technologies: (project.technologies || []).join(", ") })}>Edit</button>
                            <button className="admin-action admin-project-delete" type="button" disabled={busyProjectId === project.id} onClick={() => deleteProject(project)}>Delete</button>
                          </div>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
              <p className="admin-note">Only admin and organizer accounts can view or moderate these submissions. New submissions are always stored as Pending.</p>
            </section>
          ) : (
            <section className="admin-panel" role="tabpanel">
              <div className="admin-toolbar">
                <span className="admin-count">{loading ? "Loading registrations…" : filteredRegistrations.length + " registration" + (filteredRegistrations.length === 1 ? "" : "s")}</span>
                <input className="admin-search" type="search" placeholder="Search name, email, or grade…" aria-label="Search registrations" value={search} onChange={(event) => setSearch(event.target.value)} />
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Student</th><th>Email</th><th>Grade</th><th>Interests</th><th>Received</th><th>Status</th></tr></thead>
                  <tbody>
                    {filteredRegistrations.length === 0 && <tr><td colSpan={6} className="admin-empty">{loading ? "Loading…" : "No registrations found."}</td></tr>}
                    {filteredRegistrations.map((row) => (
                      <tr key={row.id}>
                        <td>{row.full_name}</td>
                        <td>{row.email}</td>
                        <td>{row.grade}</td>
                        <td>{row.interests}</td>
                        <td>{formatDate(row.created_at)}</td>
                        <td>
                          <select value={row.status || "new"} onChange={(event) => updateRegistrationStatus(row.id, event.target.value)} aria-label={"Status for " + row.full_name}>
                            {registrationStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="admin-note">Only organizer accounts can read these records. Status changes are saved immediately.</p>
            </section>
          )}
        </>
      )}
    </main>
  );
}

export function AdminHeader() {
  return (
    <header className="account-header">
      <Link className="brand" href="/">
        <BrandMark className="brand-mark-svg" size={36} />
        <span className="brand-name">HACK<br />CLUB</span>
      </Link>
      <span className="account-return">ORGANIZER ACCESS / PRIVATE</span>
    </header>
  );
}
