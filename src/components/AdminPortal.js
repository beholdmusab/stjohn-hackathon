"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabaseAdmin } from "@/lib/supabase";
import BrandMark from "./BrandMark";
import AdminContentPanel from "./AdminContentPanel";
import { downloadCsv } from "@/lib/downloadCsv";

const registrationStatuses = ["new", "reviewed", "accepted", "declined"];
const applicationStatuses = ["new", "reviewing", "accepted", "rejected"];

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
  const [authReady, setAuthReady] = useState(false);
  const [registrations, setRegistrations] = useState([]);
  const [applications, setApplications] = useState([]);
  const [buildBeyondRegistrations, setBuildBeyondRegistrations] = useState([]);
  const [buildBeyondSearch, setBuildBeyondSearch] = useState("");
  const [buildBeyondFilter, setBuildBeyondFilter] = useState("all");
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState("");
  const [applicationSearch, setApplicationSearch] = useState("");
  const [projectSearch, setProjectSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("pending");
  const [activeTab, setActiveTab] = useState("projects");
  const [editingProject, setEditingProject] = useState(null);
  const [projectMessage, setProjectMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busyProjectId, setBusyProjectId] = useState("");
  const [busyBuildBeyondId, setBusyBuildBeyondId] = useState("");

  const db = getSupabaseAdmin();

  useEffect(() => {
    if (!db) {
      setAuthReady(true);
      return;
    }

    let active = true;
    const navigationEntry = window.performance?.getEntriesByType?.("navigation")?.[0];

    // A full browser refresh should end the organizer session. Normal navigation
    // to the admin page still restores an existing session as usual.
    if (navigationEntry?.type === "reload") {
      db.auth.signOut().finally(() => {
        if (active) {
          setUser(null);
          setAuthReady(true);
        }
      });

      return () => {
        active = false;
      };
    }

    const { data: { subscription } } = db.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "SIGNED_OUT" || !session) {
        setUser(null);
        setAuthReady(true);
        return;
      }
      if (hasOrganizerRole(session.user)) {
        setUser(session.user);
        setAuthReady(true);
      }
    });

    // Verify the restored account with Supabase instead of signing out based
    // only on a possibly stale locally cached session object.
    db.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        // A temporary network/refresh error must not destroy a valid session.
        setAuthReady(true);
        return;
      }
      const verifiedUser = data?.user;
      if (hasOrganizerRole(verifiedUser)) {
        setUser(verifiedUser);
      } else if (verifiedUser) {
        setUser(null);
        setMessage({ text: "This account does not have organizer access.", kind: "error" });
        db.auth.signOut();
      }
      setAuthReady(true);
    }).catch(() => {
      if (active) setAuthReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [db]);

  const loadAdminData = async () => {
    if (!db) return;
    setLoading(true);
    const [registrationResult, applicationResult, projectResult, buildBeyondResult] = await Promise.all([
      db.from("member_registrations")
        .select("id,full_name,email,grade,interests,created_at,status")
        .order("created_at", { ascending: false }),
      db.from("applications")
        .select("id,full_name,email,grade,class_section,phone,participation,team_name,team_members,team_preference,project_name,project_idea,ai_tools,status,created_at")
        .order("created_at", { ascending: false }),
      db.from("student_projects")
        .select("*")
        .order("created_at", { ascending: false }),
      db.from("hackathon_registrations")
        .select("*")
        .eq("hackathon_slug", "build-beyond")
        .order("created_at", { ascending: false }),
    ]);
    if (!registrationResult.error) setRegistrations(registrationResult.data || []);
    if (applicationResult.error) {
      setProjectMessage({ kind: "error", text: "Could not load hackathon applications. Check organizer permissions and try refreshing." });
    } else {
      setApplications(applicationResult.data || []);
    }
    if (projectResult.error) {
      setProjectMessage({ kind: "error", text: "Could not load project submissions. Check the organizer permissions and try refreshing." });
    } else {
      setProjects(projectResult.data || []);
    }
    if (buildBeyondResult.error) {
      setProjectMessage({ kind: "error", text: "Could not load BUILD BEYOND registrations. Check organizer permissions and try refreshing." });
    } else {
      setBuildBeyondRegistrations(buildBeyondResult.data || []);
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
    setApplications([]);
    setBuildBeyondRegistrations([]);
    setProjects([]);
  };

  const updateApplicationStatus = async (id, status) => {
    const { error } = await db.from("applications").update({ status }).eq("id", id);
    if (error) {
      setProjectMessage({ kind: "error", text: "Could not update that hackathon application." });
      return;
    }
    setApplications((rows) => rows.map((row) => row.id === id ? { ...row, status } : row));
    setProjectMessage({ kind: "success", text: "Hackathon application status updated." });
  };

  const updateBuildBeyondStatus = async (id, status) => {
    const { error } = await db.from("hackathon_registrations").update({ status }).eq("id", id).eq("hackathon_slug", "build-beyond");
    if (error) {
      setProjectMessage({ kind: "error", text: "Could not update that BUILD BEYOND registration." });
      return;
    }
    setBuildBeyondRegistrations((rows) => rows.map((row) => row.id === id ? { ...row, status } : row));
    setProjectMessage({ kind: "success", text: "BUILD BEYOND registration status updated." });
  };

  const deleteBuildBeyondRegistration = async (row) => {
    if (!window.confirm(`Delete the BUILD BEYOND registration from ${row.full_name}? This cannot be undone.`)) return;
    setBusyBuildBeyondId(row.id);
    const { error } = await db.from("hackathon_registrations").delete().eq("id", row.id).eq("hackathon_slug", "build-beyond");
    setBusyBuildBeyondId("");
    if (error) {
      setProjectMessage({ kind: "error", text: "Could not delete that BUILD BEYOND registration. Check organizer permissions and try again." });
      return;
    }
    setBuildBeyondRegistrations((rows) => rows.filter((entry) => entry.id !== row.id));
    setProjectMessage({ kind: "success", text: "BUILD BEYOND registration deleted." });
  };

  const updateRegistrationStatus = async (id, status) => {
    const { error } = await db.from("member_registrations").update({ status }).eq("id", id);
    if (error) {
      setProjectMessage({ kind: "error", text: "Could not update that registration." });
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

  const filteredApplications = applications.filter((row) => {
    const query = applicationSearch.trim().toLowerCase();
    if (!query) return true;
    return [row.full_name, row.email, row.grade, row.class_section, row.team_name, row.team_preference, row.project_name, row.project_idea, row.ai_tools]
      .some((value) => String(value || "").toLowerCase().includes(query));
  });

  const filteredBuildBeyondRegistrations = buildBeyondRegistrations.filter((row) => {
    const matchesStatus = buildBeyondFilter === "all" || row.status === buildBeyondFilter;
    if (!matchesStatus) return false;
    const query = buildBeyondSearch.trim().toLowerCase();
    if (!query) return true;
    return [row.full_name, row.grade_class, row.contact_email, row.participation_type, row.team_preference, row.team_name, row.project_idea, row.project_category, row.team_leader_contact]
      .some((value) => String(value || "").toLowerCase().includes(query));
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
      {!authReady ? (
        <section className="admin-auth-restoring" role="status" aria-live="polite">
          <span className="admin-login-dot" />
          <p>Restoring organizer session…</p>
        </section>
      ) : !user ? (
        <section className="admin-login-shell">
          <div className="admin-login-intro">
            <div className="admin-login-brand"><BrandMark className="brand-mark-svg" size={44} /><span>STJHC <b>·</b> ORGANIZER ACCESS</span></div>
            <p className="section-kicker">PRIVATE WORKSPACE / 01</p>
            <h1>Your work.<br /><span>One clear view.</span></h1>
            <p className="admin-login-copy">A private space to review student projects, follow applications, and keep the club moving.</p>
            <div className="admin-login-assurance"><span className="admin-lock-mark">⌑</span><div><strong>Organizer access only</strong><small>Sign in with your authorized account.</small></div></div>
            <Link className="admin-login-back" href="/">← Back to public website</Link>
          </div>
          <div className="admin-login-form-panel">
            <div className="admin-login-form-heading"><span className="admin-login-dot" /><span>SECURE SIGN IN</span></div>
            <h2>Welcome back.</h2>
            <p>Enter your organizer credentials to continue.</p>
            {message && <div className="auth-message" data-kind={message.kind} role="status">{message.text}</div>}
            <form id="admin-login-form" onSubmit={login}>
              <label htmlFor="admin-email">Email address</label>
              <input id="admin-email" type="email" autoComplete="username" placeholder="you@school.edu" value={email} onChange={(event) => setEmail(event.target.value)} required />
              <label htmlFor="admin-password">Password</label>
              <input id="admin-password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} required />
              <button className="account-submit" type="submit" disabled={loading}>{loading ? "Signing in…" : <>Enter dashboard <span>↗</span></>}</button>
            </form>
            <span className="admin-login-footnote">PRIVATE · ST. JOHN HACKATHON CLUB</span>
          </div>
        </section>
      ) : (
        <>
          <div className="admin-topline">
            <div>
              <p className="section-kicker">STJHC / PRIVATE PORTAL</p>
              <h1 className="admin-title">Community dashboard.</h1>
              <p>Review projects, manage registrations, and publish club updates.</p>
            </div>
            <button className="admin-action" id="admin-signout" type="button" onClick={signOut}>Sign out</button>
          </div>

          <div className="admin-overview-stats" aria-label="Dashboard overview">
            <article className="admin-stat-card"><span>PROJECTS IN REVIEW</span><strong>{projectCounts.pending}</strong><small>Waiting for a decision</small></article>
            <article className="admin-stat-card"><span>PUBLIC SHOWCASE</span><strong>{projectCounts.approved}</strong><small>Approved student projects</small></article>
            <article className="admin-stat-card"><span>PREVIOUS HACKATHON</span><strong>{applications.length}</strong><small>Make Anything Useful with AI entries</small></article>
            <article className="admin-stat-card"><span>BUILD BEYOND ENTRIES</span><strong>{buildBeyondRegistrations.length}</strong><small>New flagship registrations</small></article>
            <article className="admin-stat-card"><span>CLUB REGISTRATIONS</span><strong>{registrations.length}</strong><small>Student registrations received</small></article>
          </div>

          <div className="admin-tabs" role="tablist" aria-label="Organizer dashboard sections">
            <button type="button" role="tab" aria-selected={activeTab === "projects"} className={activeTab === "projects" ? "is-active" : ""} onClick={() => setActiveTab("projects")}>
              Project submissions <b>{projectCounts.pending}</b>
            </button>
            <button type="button" role="tab" aria-selected={activeTab === "hackathon"} className={activeTab === "hackathon" ? "is-active" : ""} onClick={() => setActiveTab("hackathon")}>
              Previous hackathon <b>{applications.filter((row) => row.status === "new").length}</b>
            </button>
            <button type="button" role="tab" aria-selected={activeTab === "build-beyond"} className={activeTab === "build-beyond" ? "is-active" : ""} onClick={() => setActiveTab("build-beyond")}>
              BUILD BEYOND <b>{buildBeyondRegistrations.filter((row) => row.status === "new").length}</b>
            </button>
            <button type="button" role="tab" aria-selected={activeTab === "registrations"} className={activeTab === "registrations" ? "is-active" : ""} onClick={() => setActiveTab("registrations")}>
              Club registrations
            </button>
            <button type="button" role="tab" aria-selected={activeTab === "publishing"} className={activeTab === "publishing" ? "is-active" : ""} onClick={() => setActiveTab("publishing")}>
              Publishing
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
          ) : activeTab === "hackathon" ? (
            <section className="admin-panel admin-applications-panel" role="tabpanel">
              <div className="admin-applications-heading">
                <div><p className="section-kicker">EVENT INTAKE / HACKATHON</p><h2>Make Anything Useful with AI.</h2><p>Previous hackathon applications remain in this separate historical queue.</p></div>
                <div className="admin-heading-actions"><div className="admin-count">{loading ? "Loading…" : filteredApplications.length + " application" + (filteredApplications.length === 1 ? "" : "s")}</div><button type="button" className="admin-action" disabled={!filteredApplications.length} onClick={() => downloadCsv(filteredApplications, [{key:"created_at",label:"Submitted"},{key:"full_name",label:"Name"},{key:"email",label:"Email"},{key:"grade",label:"Grade"},{key:"class_section",label:"Class"},{key:"participation",label:"Participation"},{key:"team_preference",label:"Team preference"},{key:"team_name",label:"Team"},{key:"team_members",label:"Team members"},{key:"project_name",label:"Project"},{key:"project_idea",label:"Project idea"},{key:"ai_tools",label:"AI tools"},{key:"status",label:"Status"}], "ai-hackathon-applications.csv")}>Export CSV</button></div>
              </div>
              <div className="admin-toolbar"><input className="admin-search" type="search" placeholder="Search applicant, team, project, or email…" aria-label="Search hackathon applications" value={applicationSearch} onChange={(event) => setApplicationSearch(event.target.value)} /></div>
              {projectMessage && <p className={"admin-project-message " + projectMessage.kind} role="status">{projectMessage.text}</p>}
              <div className="admin-application-grid">
                {filteredApplications.length === 0 ? <p className="admin-empty">{loading ? "Loading applications…" : "No hackathon applications found."}</p> : filteredApplications.map((row) => (
                  <article className="admin-application-card admin-hackathon-card" key={row.id}>
                    <div className="admin-application-card-top"><span className={"admin-application-status status-" + (row.status || "new")}>{row.status || "new"}</span><time>{formatDate(row.created_at)}</time></div>
                    <div className="admin-hackathon-kind">{row.team_preference === "looking_for_team" ? "LOOKING FOR TEAMMATES" : row.participation === "team" ? "TEAM ENTRY" : "SOLO ENTRY"}</div>
                    <h3>{row.project_name || row.team_name || row.full_name}</h3>
                    <p className="admin-hackathon-applicant">{row.full_name} · {row.email}</p>
                    <div className="admin-application-details admin-hackathon-details">
                      <div><span>GRADE / SECTION</span><strong>{[row.grade, row.class_section].filter(Boolean).join(" · ") || "Not provided"}</strong></div>
                      <div><span>TEAM</span><strong>{row.participation === "team" ? (row.team_name || "Team name not provided") : "Individual participant"}</strong></div>
                      {row.team_members && <div className="admin-hackathon-wide"><span>TEAM MEMBERS</span><strong>{row.team_members}</strong></div>}
                      {row.phone && <div><span>PHONE</span><strong>{row.phone}</strong></div>}
                    </div>
                    {row.project_idea && <div className="admin-hackathon-idea"><span>PROJECT IDEA</span><p>{row.project_idea}</p></div>}
                    {row.ai_tools && <p className="admin-hackathon-tools"><b>AI TOOLS</b> {row.ai_tools}</p>}
                    <label className="admin-application-status-control">APPLICATION STATUS
                      <select value={row.status || "new"} onChange={(event) => updateApplicationStatus(row.id, event.target.value)} aria-label={"Status for " + row.full_name}>
                        {applicationStatuses.map((status) => <option key={status} value={status}>{status.charAt(0).toUpperCase() + status.slice(1)}</option>)}
                      </select>
                    </label>
                  </article>
                ))}
              </div>
              <p className="admin-note">Application details are visible only to authorized organizers. Status changes are saved immediately.</p>
            </section>
                    ) : activeTab === "build-beyond" ? (
            <section className="admin-panel admin-applications-panel" role="tabpanel">
              <div className="admin-applications-heading">
                <div><p className="section-kicker">EVENT INTAKE / BUILD BEYOND</p><h2>BUILD BEYOND registrations.</h2><p>Review individual and team registrations for the new flagship hardware and software hackathon.</p></div>
                <div className="admin-heading-actions"><div className="admin-count">{loading ? "Loading…" : filteredBuildBeyondRegistrations.length + " registration" + (filteredBuildBeyondRegistrations.length === 1 ? "" : "s")}</div><button type="button" className="admin-action" disabled={!filteredBuildBeyondRegistrations.length} onClick={() => downloadCsv(filteredBuildBeyondRegistrations, [{key:"created_at",label:"Submitted"},{key:"full_name",label:"Name"},{key:"contact_email",label:"Email"},{key:"grade_class",label:"Grade / class"},{key:"participation_type",label:"Participation"},{key:"team_preference",label:"Team preference"},{key:"team_name",label:"Team"},{key:"team_members",label:"Team members"},{key:"team_leader_contact",label:"Team leader contact"},{key:"project_category",label:"Category"},{key:"project_idea",label:"Project idea"},{key:"previous_experience",label:"Experience"},{key:"planned_tools",label:"Tools"},{key:"additional_comments",label:"Comments"},{key:"status",label:"Status"}], "build-beyond-registrations.csv")}>Export CSV</button></div>
              </div>
              <div className="admin-project-filters admin-build-beyond-filters" aria-label="Filter BUILD BEYOND registrations">
                {["all", "new", "reviewing", "approved", "rejected"].map((status) => (
                  <button type="button" key={status} className={buildBeyondFilter === status ? "is-active" : ""} aria-pressed={buildBeyondFilter === status} onClick={() => setBuildBeyondFilter(status)}>
                    {status === "all" ? "All" : status.charAt(0).toUpperCase() + status.slice(1)}
                    {status !== "all" && <b>{buildBeyondRegistrations.filter((row) => row.status === status).length}</b>}
                  </button>
                ))}
                <input className="admin-search" type="search" placeholder="Search name, team, email, or idea…" aria-label="Search BUILD BEYOND registrations" value={buildBeyondSearch} onChange={(event) => setBuildBeyondSearch(event.target.value)} />
              </div>
              {projectMessage && <p className={"admin-project-message " + projectMessage.kind} role="status">{projectMessage.text}</p>}
              <div className="admin-application-grid">
                {filteredBuildBeyondRegistrations.length === 0 ? <p className="admin-empty">{loading ? "Loading BUILD BEYOND registrations…" : "No BUILD BEYOND registrations found."}</p> : filteredBuildBeyondRegistrations.map((row) => (
                  <article className="admin-application-card admin-build-beyond-card" key={row.id}>
                    <div className="admin-application-card-top"><span className={"admin-application-status status-" + (row.status || "new")}>{row.status || "new"}</span><time>{formatDate(row.created_at)}</time></div>
                    <div className="admin-hackathon-kind">{row.team_preference === "looking_for_team" ? "LOOKING FOR TEAMMATES" : row.participation_type === "team" ? "TEAM ENTRY" : "INDIVIDUAL ENTRY"} · {row.project_category}</div>
                    <h3>{row.full_name}</h3>
                    <a className="admin-application-email" href={"mailto:" + row.contact_email}>{row.contact_email}</a>
                    <div className="admin-application-details admin-hackathon-details">
                      <div><span>GRADE / CLASS</span><strong>{row.grade_class}</strong></div>
                      <div><span>CATEGORY</span><strong>{row.project_category}</strong></div>
                      {row.participation_type === "team" && <>
                        <div><span>TEAM NAME</span><strong>{row.team_name}</strong></div>
                        <div><span>TEAM LEADER CONTACT</span><strong>{row.team_leader_contact}</strong></div>
                        <div className="admin-hackathon-wide"><span>TEAM MEMBERS</span><strong>{(row.team_members || []).map((member) => `${member.name} · ${member.grade}`).join("; ")}</strong></div>
                      </>}
                    </div>
                    <div className="admin-hackathon-idea"><span>PROJECT IDEA / PROBLEM</span><p>{row.project_idea}</p></div>
                    {row.previous_experience && <p className="admin-hackathon-tools"><b>EXPERIENCE</b> {row.previous_experience}</p>}
                    {row.planned_tools && <p className="admin-hackathon-tools"><b>TOOLS</b> {row.planned_tools}</p>}
                    {row.additional_comments && <p className="admin-hackathon-tools"><b>COMMENTS</b> {row.additional_comments}</p>}
                    <div className="admin-project-actions admin-build-beyond-actions">
                      {row.status !== "reviewing" && row.status !== "approved" && <button className="admin-action" type="button" onClick={() => updateBuildBeyondStatus(row.id, "reviewing")}>Mark reviewing</button>}
                      {row.status !== "approved" && <button className="admin-action admin-project-approve" type="button" onClick={() => updateBuildBeyondStatus(row.id, "approved")}>Approve</button>}
                      {row.status !== "rejected" && <button className="admin-action admin-project-reject" type="button" onClick={() => updateBuildBeyondStatus(row.id, "rejected")}>Reject</button>}
                      <button className="admin-action admin-project-delete" type="button" disabled={busyBuildBeyondId === row.id} onClick={() => deleteBuildBeyondRegistration(row)}>{busyBuildBeyondId === row.id ? "Deleting…" : "Delete"}</button>
                    </div>
                  </article>
                ))}
              </div>
              <p className="admin-note">BUILD BEYOND entries are stored separately from the previous AI hackathon and permanent student project submissions. Only authorized organizers can review or change status.</p>
            </section>
          ) : activeTab === "publishing" ? (
            <AdminContentPanel db={db} user={user} />
          ) : (
            <section className="admin-panel admin-applications-panel" role="tabpanel">
              <div className="admin-applications-heading">
                <div><p className="section-kicker">STUDENT INTAKE / CLUB</p><h2>Club registrations.</h2><p>Each student request is kept in its own card. Update its status as you review it.</p></div>
                <div className="admin-heading-actions"><div className="admin-count">{loading ? "Loading…" : filteredRegistrations.length + " registration" + (filteredRegistrations.length === 1 ? "" : "s")}</div><button type="button" className="admin-action" disabled={!filteredRegistrations.length} onClick={() => downloadCsv(filteredRegistrations, [{key:"created_at",label:"Submitted"},{key:"full_name",label:"Name"},{key:"email",label:"Email"},{key:"grade",label:"Grade"},{key:"interests",label:"Interests"},{key:"status",label:"Status"}], "club-registrations.csv")}>Export CSV</button></div>
              </div>
              <div className="admin-toolbar"><input className="admin-search" type="search" placeholder="Search name, email, or grade…" aria-label="Search registrations" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
              {projectMessage && <p className={"admin-project-message " + projectMessage.kind} role="status">{projectMessage.text}</p>}
              <div className="admin-application-grid">
                {filteredRegistrations.length === 0 ? <p className="admin-empty">{loading ? "Loading registrations…" : "No registrations found."}</p> : filteredRegistrations.map((row) => (
                  <article className="admin-application-card" key={row.id}>
                    <div className="admin-application-card-top"><span className={"admin-application-status status-" + (row.status || "new")}>{row.status || "new"}</span><time>{formatDate(row.created_at)}</time></div>
                    <h3>{row.full_name}</h3>
                    <a className="admin-application-email" href={"mailto:" + row.email}>{row.email}</a>
                    <div className="admin-application-details"><div><span>GRADE</span><strong>{row.grade || "Not provided"}</strong></div><div><span>INTERESTS</span><strong>{row.interests || "Not provided"}</strong></div></div>
                    <label className="admin-application-status-control">APPLICATION STATUS
                      <select value={row.status || "new"} onChange={(event) => updateRegistrationStatus(row.id, event.target.value)} aria-label={"Status for " + row.full_name}>
                        {registrationStatuses.map((status) => <option key={status} value={status}>{status.charAt(0).toUpperCase() + status.slice(1)}</option>)}
                      </select>
                    </label>
                  </article>
                ))}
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
        <span className="brand-name">HACKATHON<br />CLUB</span>
      </Link>
      <span className="account-return">ORGANIZER ACCESS / PRIVATE</span>
    </header>
  );
}
