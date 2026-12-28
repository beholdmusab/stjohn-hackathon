"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import BrandMark from "./BrandMark";

export default function ItemDetail() {
  const params = useSearchParams();
  const kind = params.get("kind");
  const id = params.get("id");
  const [state, setState] = useState({ message: "Loading public details…", item: null });

  useEffect(() => {
    const db = getSupabase();
    if (!db) {
      setState({
        message: "Public detail pages will appear here when the club publishes them. The homepage remains available without an account.",
        item: null,
      });
      return;
    }
    if (!id || !["project", "hackathon"].includes(kind)) {
      setState({ message: "This public item could not be found.", item: null });
      return;
    }
    const table = kind === "project" ? "projects" : "hackathons";
    const columns =
      kind === "project"
        ? "id,title,description,preview_url,technologies,created_at"
        : "id,title,theme,description,starts_at,ends_at,eligibility,rules";
    let query = db.from(table).select(columns).eq("id", id).eq("status", "published");
    if (kind === "project") query = query.eq("visibility", "public");
    query.maybeSingle().then(({ data: item, error }) => {
      if (error || !item) {
        setState({ message: "This item is unavailable or is no longer published.", item: null });
      } else {
        setState({ message: "", item });
      }
    });
  }, [kind, id]);

  const { item, message } = state;

  return (
    <div className="public-detail-page">
      <header className="account-header">
        <Link className="brand" href="/">
          <BrandMark className="brand-mark-svg" size={36} />
          <span className="brand-name">HACK<br />CLUB</span>
        </Link>
        <nav className="detail-nav">
          <Link href="/#hackathons">Hackathons</Link>
          <Link href="/#projects">Projects</Link>
          <Link className="public-register" href="/register">Register</Link>
          <Link className="public-login" href="/admin">Organizer portal</Link>
        </nav>
      </header>
      <main className="detail-main" id="detail-main">
        <Link className="detail-back" href="/">← Back to the public site</Link>
        {message && <div className="detail-message" role="status">{message}</div>}
        {item && (
          <article className="detail-content">
            <p className="section-kicker">PUBLIC {kind.toUpperCase()} / STJHC</p>
            <h1>{item.title}</h1>
            {kind === "project" ? (
              <>
                {item.preview_url && /^https:\/\//i.test(item.preview_url) && (
                  <img className="detail-image" src={item.preview_url} alt={`${item.title} project preview`} loading="lazy" />
                )}
                <p className="detail-description">{item.description}</p>
                {item.technologies?.length > 0 && <p className="detail-meta">TECH / {item.technologies.join(" + ")}</p>}
              </>
            ) : (
              <>
                {item.theme && <p className="detail-theme">{item.theme}</p>}
                <p className="detail-description">{item.description}</p>
                {item.starts_at && (
                  <p className="detail-meta">STARTS / {new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.starts_at))}</p>
                )}
                {item.eligibility && <p className="detail-meta">ELIGIBILITY / {item.eligibility}</p>}
                {item.rules && <div className="detail-rules">{item.rules}</div>}
              </>
            )}
            <a className="button button-orange detail-contact" href="mailto:hackathon@stjohn.edu.et">Ask the club about this ↗</a>
          </article>
        )}
      </main>
      <footer className="account-footer">
        <a href="mailto:hackathon@stjohn.edu.et">Contact the club ↗</a>
        <span>Public details are open to everyone.</span>
      </footer>
    </div>
  );
}
