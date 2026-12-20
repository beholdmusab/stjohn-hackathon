"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import BrandMark from "./BrandMark";

const statuses = ["new", "reviewed", "accepted", "declined"];

export default function AdminPortal() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState(null);
  const [session, setSession] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const db = getSupabase();

  useEffect(() => {
    if (!db) return;
    db.auth.getSession().then(({ data }) => {
      const found = data?.session;
      if (found?.user?.email) setSession(found.user.email);
    });
  }, [db]);

  const loadRegistrations = async () => {
    if (!db) return;
    setLoading(true);
    const { data, error } = await db
      .from("member_registrations")
      .select("id,full_name,email,grade,interests,created_at,status")
      .order("created_at", { ascending: false });
    if (!error) setRegistrations(data || []);
    setLoading(false);
  };

  useEffect(() => {
    if (session) loadRegistrations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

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
    const organizerEmail = data.user?.email;
    const { data: allowed, error: allowedError } = await db
      .from("organizer_accounts")
      .select("email")
      .eq("email", organizerEmail)
      .maybeSingle();
    if (allowedError || !allowed) {
      await db.auth.signOut();
      setMessage({ text: "This account is not an organizer account.", kind: "error" });
      return;
    }
    setSession(organizerEmail);
    setMessage(null);
  };

  const signOut = async () => {
    await db?.auth.signOut();
    setSession(null);
    setRegistrations([]);
  };

  const updateStatus = async (id, status) => {
    setRegistrations((rows) => rows.map((row) => (row.id === id ? { ...row, status } : row)));
    await db?.from("member_registrations").update({ status }).eq("id", id);
  };

  const filtered = registrations.filter((row) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [row.full_name, row.email, row.grade].some((value) => String(value).toLowerCase().includes(q));
  });

  return (
    <main className="admin-main">
      {!session ? (
        <section className="admin-panel admin-login">
          <p className="section-kicker">STJHC / ORGANIZER PORTAL</p>
          <h1>Sign in to manage registrations.</h1>
          <p>Only designated organizers can view student submissions. This sign-in is not for students.</p>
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
              <h1 className="admin-title">Registrations.</h1>
              <p>Student applications submitted through the public website.</p>
            </div>
            <button className="admin-action" id="admin-signout" type="button" onClick={signOut}>Sign out</button>
          </div>
          <div className="admin-panel">
            <div className="admin-toolbar">
              <span className="admin-count">{loading ? "Loading registrations…" : `${filtered.length} registration${filtered.length === 1 ? "" : "s"}`}</span>
              <input className="admin-search" type="search" placeholder="Search name, email, or grade…" aria-label="Search registrations" value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Student</th><th>Email</th><th>Grade</th><th>Interests</th><th>Received</th><th>Status</th></tr></thead>
                <tbody>
                  {filtered.length === 0 && <tr><td colSpan={6} className="admin-empty">{loading ? "Loading…" : "No registrations found."}</td></tr>}
                  {filtered.map((row) => (
                    <tr key={row.id}>
                      <td>{row.full_name}</td>
                      <td>{row.email}</td>
                      <td>{row.grade}</td>
                      <td>{row.interests}</td>
                      <td>{new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(row.created_at))}</td>
                      <td>
                        <select value={row.status || "new"} onChange={(event) => updateStatus(row.id, event.target.value)} aria-label={`Status for ${row.full_name}`}>
                          {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="admin-note">Only organizer accounts can read these records. Status changes are saved immediately.</p>
          </div>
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
