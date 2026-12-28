"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "full", timeStyle: "short" }).format(new Date(value));
}

function eventHref(slug) {
  if (slug === "build-beyond" || slug === "make-anything-useful") return "/hackathons/" + slug;
  return "/hackathons";
}

export default function CalendarContent() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const db = getSupabase();
    let alive = true;
    if (!db) {
      setLoading(false);
      setError(true);
      return () => { alive = false; };
    }
    db.from("hackathon_milestones")
      .select("id,hackathon_slug,hackathon_title,title,kind,starts_at,ends_at,description")
      .eq("status", "published")
      .order("starts_at", { ascending: true })
      .then(({ data, error: queryError }) => {
        if (!alive) return;
        if (queryError) setError(true);
        else {
          const now = Date.now();
          setItems((data || []).filter((item) => new Date(item.ends_at || item.starts_at).getTime() >= now));
        }
        setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const groups = items.reduce((result, item) => {
    const key = item.hackathon_slug;
    if (!result[key]) result[key] = { title: item.hackathon_title, items: [] };
    result[key].items.push(item);
    return result;
  }, {});

  return (
    <main className="public-records-page" id="main-content">
      <div className="public-records-hero">
        <p className="section-kicker">STJHC / IMPORTANT DATES</p>
        <h1>Mark the <em>dates.</em></h1>
        <p>Registration windows, build periods, submission deadlines, judging, and results appear here when organizers confirm them.</p>
      </div>
      {loading ? <p className="records-state" role="status">Loading the calendar…</p> : error ? (
        <p className="records-state" role="alert">The calendar could not be loaded right now. Please try again later.</p>
      ) : Object.keys(groups).length === 0 ? (
        <div className="records-empty"><span>CALENDAR / 001</span><h2>No dates published yet.</h2><p>There are no upcoming competition dates to show. Confirmed dates will appear here when organizers publish them.</p></div>
      ) : (
        <div className="records-groups">
          {Object.entries(groups).map(([slug, group]) => (
            <section className="records-group" key={slug}>
              <div className="records-group-heading"><div><p className="section-kicker">HACKATHON</p><h2>{group.title}</h2></div><Link href={eventHref(slug)}>Event details ↗</Link></div>
              <div className="calendar-timeline">
                {group.items.map((item) => (
                  <article className="calendar-item" key={item.id}>
                    <span className="calendar-dot" aria-hidden="true" />
                    <div><p className="calendar-kind">{item.kind.replaceAll("_", " ")}</p><h3>{item.title}</h3><time dateTime={item.starts_at}>{formatDate(item.starts_at)}</time>{item.ends_at && <p className="calendar-end">Until {formatDate(item.ends_at)}</p>}{item.description && <p>{item.description}</p>}</div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      <div className="records-back-links"><Link href="/">← Back to homepage</Link><Link href="/winners">Winners archive ↗</Link></div>
    </main>
  );
}
