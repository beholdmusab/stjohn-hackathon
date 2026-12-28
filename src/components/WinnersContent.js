"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

const places = { 1: "1ST PLACE", 2: "2ND PLACE", 3: "3RD PLACE" };

export default function WinnersContent() {
  const [rows, setRows] = useState([]);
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
    db.from("hackathon_winners")
      .select("id,hackathon_slug,hackathon_title,competition_date,place,winner_name,project_name,project_image_url,project_url")
      .eq("status", "published")
      .order("competition_date", { ascending: false })
      .order("place", { ascending: true })
      .then(({ data, error: queryError }) => {
        if (!alive) return;
        if (queryError) setError(true);
        else setRows(data || []);
        setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const groups = rows.reduce((result, row) => {
    const key = row.hackathon_slug;
    if (!result[key]) result[key] = { title: row.hackathon_title, date: row.competition_date, winners: [] };
    result[key].winners.push(row);
    return result;
  }, {});

  return (
    <main className="public-records-page" id="main-content">
      <div className="public-records-hero">
        <p className="section-kicker">STJHC / RESULTS ARCHIVE</p>
        <h1>Built. Shown. <em>Recognized.</em></h1>
        <p>A permanent record of published competition results and the student projects behind them.</p>
      </div>
      {loading ? <p className="records-state" role="status">Loading published results…</p> : error ? (
        <p className="records-state" role="alert">The winners archive could not be loaded right now. Please try again later.</p>
      ) : Object.keys(groups).length === 0 ? (
        <div className="records-empty"><span>ARCHIVE / 001</span><h2>No winners published yet.</h2><p>When a competition is completed and results are confirmed, the winners will appear here. No results are invented or pre-filled.</p></div>
      ) : (
        <div className="records-groups">
          {Object.entries(groups).map(([slug, group]) => (
            <section className="records-group" key={slug}>
              <div className="records-group-heading"><div><p className="section-kicker">{group.date || "COMPETITION RESULTS"}</p><h2>{group.title}</h2></div><span>OFFICIAL RESULTS</span></div>
              <div className="winners-grid">
                {group.winners.map((winner) => (
                  <article className="winner-card" key={winner.id}>
                    {winner.project_image_url && <img src={winner.project_image_url} alt={winner.project_name + " project"} loading="lazy" />}
                    <p className="winner-place">{places[winner.place] || "PLACED"}</p>
                    <h3>{winner.project_name}</h3>
                    <p className="winner-author">By {winner.winner_name}</p>
                    {winner.project_url && <a href={winner.project_url} target="_blank" rel="noopener noreferrer">View winning project ↗</a>}
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      <div className="records-back-links"><Link href="/">← Back to homepage</Link><Link href="/calendar">Hackathon calendar ↗</Link></div>
    </main>
  );
}
