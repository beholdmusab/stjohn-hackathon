"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Carousel, { HackathonCard, ProjectCard } from "./Carousel";
import Reveal from "./Reveal";
import { getSupabase } from "@/lib/supabase";

const onlineHackathonAnnouncement = {
  id: "make-anything-useful-online-announcement",
  title: "Make Anything Useful with AI will be fully online",
  body: "The St. John's Hackathon Club and AI Club's Make Anything Useful with AI hackathon will be fully online. Build and participate remotely, then submit a live link or recorded demo for the online showcase. No in-person attendance is required. Registration opens January 1, 2027 at midnight Ethiopia time. The event will run for 2–3 days; exact dates and submission deadlines will be announced separately.",
  published_at: "2026-12-30T04:00:00.000Z",
  image_url: null,
  external_url: "/hackathons/make-anything-useful",
};

function managedEventStatus(event, now = Date.now()) {
  const opens = event.registration_opens_at ? new Date(event.registration_opens_at).getTime() : null;
  const closes = event.registration_closes_at ? new Date(event.registration_closes_at).getTime() : null;
  const starts = event.starts_at ? new Date(event.starts_at).getTime() : null;
  const ends = event.ends_at ? new Date(event.ends_at).getTime() : null;
  const deadline = event.submission_deadline ? new Date(event.submission_deadline).getTime() : null;
  const judging = event.judging_starts_at ? new Date(event.judging_starts_at).getTime() : null;
  const results = event.results_at ? new Date(event.results_at).getTime() : null;
  if (results && now >= results) return "Completed";
  if (judging && now >= judging && (!results || now < results)) return "Judging";
  if (deadline && starts && now >= starts && now <= deadline) return "Submissions Open";
  if (opens && now < opens) return "Upcoming";
  if (opens && now >= opens && (!closes || now <= closes)) return "Registration Open";
  if (closes && now > closes) return "Registration Closed";
  if (starts && now < starts) return "Upcoming";
  if (starts && now >= starts && (!ends || now <= ends)) return "In Progress";
  return "Dates pending";
}

export async function loadItems(source, kind) {
  if (kind === "hackathon") {
    const featuredEvents = [
      {
        id: "build-beyond",
        title: "BUILD BEYOND",
        tagline: "Turn ideas into reality.",
        description: "An anything-goes hackathon. Build hardware, software, or a combination of both. AI tools are permitted.",
        category: "STJHC / OPEN-ENDED HACKATHON",
        href: "/hackathons/build-beyond",
        registerHref: "/hackathons/build-beyond#register",
        meta: "HARDWARE + SOFTWARE · AI TOOLS PERMITTED",
        featured: true,
        eventType: "build-beyond",
        prizeTotal: "$30",
        prizeDetail: "ANY AVAILABLE SUBSCRIPTIONS · NOT CASH",
        prizes: [["$15", "1st place"], ["$10", "2nd place"], ["$5", "3rd place"]],
        actionLabel: "STARTS FEB 1, 2027",
        statusLabel: "STARTS FEB 1, 2027",
        statusKind: "closed",
        registrationOpen: false,
      },
      {
        id: "make-anything-useful-with-ai",
        title: "Make Anything Useful with AI",
        tagline: "Turn AI into something useful.",
        description: "A fully online collaborative hackathon from the St. John Hackathon Club and the AI Club. Build something genuinely useful with AI and present it remotely.",
        category: "IN COLLABORATION WITH THE AI CLUB",
        href: "/hackathons/make-anything-useful",
        registerHref: "/hackathons/make-anything-useful#register",
        meta: "FULLY ONLINE · AI-FOCUSED · ST. JOHN HACKATHON CLUB × AI CLUB",
        featured: false,
        eventType: "ai-club",
        prizes: [],
        actionLabel: "REGISTRATION OPENS JAN 1",
        statusLabel: "OPENS JANUARY 1, 2027",
        statusKind: "neutral",
      },
    ];
    const db = getSupabase();
    if (!db) return featuredEvents;
    const { data, error } = await db.from("hackathons")
      .select("id,slug,title,theme,tagline,description,starts_at,ends_at,registration_opens_at,registration_closes_at,submission_deadline,judging_starts_at,results_at,prize_summary")
      .eq("status", "published")
      .order("starts_at", { ascending: true });
    if (error || !Array.isArray(data)) return featuredEvents;
    const featuredSlugs = new Set(["build-beyond", "make-anything-useful"]);
    const managed = data.filter((record) => record.slug && !featuredSlugs.has(record.slug)).map((record) => {
      const status = managedEventStatus(record);
      const href = "/hackathons/" + record.slug;
      return {
        id: record.id,
        title: record.title,
        tagline: record.tagline || record.theme || "",
        description: record.description,
        category: record.theme ? "STJHC / " + record.theme.toUpperCase() : "STJHC / HACKATHON",
        href,
        registerHref: href + "#register",
        meta: record.starts_at ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(record.starts_at)) : "DATES TO BE ANNOUNCED",
        statusLabel: status.toUpperCase(),
        statusKind: status === "Registration Open" || status === "Submissions Open" ? "open" : status === "Registration Closed" || status === "Completed" ? "closed" : "neutral",
        actionLabel: status.toUpperCase(),
        prizeSummary: record.prize_summary || "",
        eventType: "managed",
      };
    });
    return [...featuredEvents, ...managed];
  }
  const db = getSupabase();
  if (db) {
    if (kind === "project") {
      const [legacyResult, studentResult] = await Promise.all([
        db.from("projects")
          .select("id,title,description,preview_url,github_url,technologies,created_at")
          .eq("status", "published")
          .eq("visibility", "public")
          .order("created_at", { ascending: false }),
        db.from("student_projects")
          .select("id,project_name,student_name,description,cover_image_url,live_url,github_url,technologies,approved_at")
          .eq("status", "approved")
          .order("approved_at", { ascending: false }),
      ]);

      const studentProjects = !studentResult.error && Array.isArray(studentResult.data)
        ? studentResult.data.map((record) => ({
            id: record.id,
            title: record.project_name,
            description: record.description,
            category: "STUDENT PROJECT",
            href: record.live_url,
            githubUrl: record.github_url || undefined,
            external: true,
            image: record.cover_image_url,
            imageAlt: record.project_name + " project cover",
            imageLabel: "STUDENT PROJECT",
            author: record.student_name,
            technologies: record.technologies || [],
          }))
        : [];

      const memberProjects = !legacyResult.error && Array.isArray(legacyResult.data)
        ? legacyResult.data.map((record) => ({
            id: record.id,
            title: record.title,
            description: record.description,
            category: "MEMBER PROJECT",
            href: "/item?kind=project&id=" + encodeURIComponent(record.id),
            githubUrl: record.github_url || undefined,
            image: record.preview_url || undefined,
            imageAlt: record.title ? record.title + " project preview" : "Project preview",
            imageLabel: "PROJECT PREVIEW",
            technologies: record.technologies || [],
          }))
        : [];

      return [...studentProjects, ...memberProjects];
    }

    const { data, error } = await db
      .from("hackathons")
      .select("id,title,theme,description,starts_at")
      .eq("status", "published")
      .order("starts_at", { ascending: true });

    if (!error && Array.isArray(data)) {
      const published = data.map((record) => ({
        title: record.title,
        description: record.description,
        category: "HACKATHON",
        href: "/item?kind=hackathon&id=" + encodeURIComponent(record.id),
        theme: record.theme || "CLUB CHALLENGE",
        meta: record.starts_at
          ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(record.starts_at))
          : "DETAILS IN EVENT BRIEF",
      }));
      const featured = {
        title: "Make Anything Useful with AI",
        description: "A student-led challenge to turn an idea into something genuinely useful with AI.",
        category: "STJHC HACKATHON",
        href: "/hackathons/make-anything-useful",
        theme: "MAKE ANYTHING USEFUL WITH AI",
        meta: "2–3 DAYS · ST. JOHN'S STUDENTS",
        prizeLabel: "$30 WORTH OF AI-TOOL PRIZES",
      };
      return [featured, ...published.filter((item) => item.href !== featured.href)];
    }
  }

  try {
    const response = await fetch(source, { headers: { Accept: "application/json" } });
    if (!response.ok) return [];
    const items = await response.json();
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

export const emptyHackathons = (
  <article className="empty-state empty-hackathons" data-empty="hackathons">
    <div className="empty-hack-art" aria-hidden="true">
      <img src="https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=760&q=78" alt="" loading="lazy" />
      <span>?</span><i /><b />
    </div>
    <div className="empty-hack-copy">
      <p className="empty-label">NO BRIEF PUBLISHED</p>
      <h3>The board is clear.</h3>
      <p>No upcoming hackathons are listed. When a challenge is confirmed, its brief and participation details will live here.</p>
      <span className="empty-rule">ROOM FOR THE NEXT BIG QUESTION</span>
    </div>
  </article>
);

export const emptyProjects = (
  <article className="empty-state empty-projects" data-empty="projects">
    <div className="project-empty-visual" aria-hidden="true">
      <img src="https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=760&q=78" alt="" loading="lazy" />
      <span className="project-empty-kicker">PROJECT / SHELF</span>
      <span className="project-empty-title">YOUR<br /><em>IDEA</em><br />HERE</span>
      <i /><b /><small>BUILD / SHARE / REPEAT</small>
    </div>
    <div className="empty-project-copy">
      <p className="empty-label">THE PROJECT SHELF</p>
      <h3>Nothing published yet.</h3>
      <span className="empty-rule">NO MADE-UP WORK. JUST SPACE TO GROW.</span>
    </div>
  </article>
);

export function Announcements() {
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
  }, []);

  useEffect(() => {
    const db = getSupabase();
    if (!db) return;
    db.from("announcements")
      .select("id,title,body,published_at,image_url,external_url")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(4)
      .then(({ data, error }) => {
        if (!error) setAnnouncements(data || []);
      });
  }, []);

  useEffect(() => {
    const db = getSupabase();
    if (!db) return;
    db.from("hackathons")
      .select("id,slug,title,theme,description,starts_at")
      .eq("status", "published")
      .lt("starts_at", new Date().toISOString())
      .order("starts_at", { ascending: false })
      .limit(6)
      .then(({ data, error }) => {
        if (!error && Array.isArray(data)) setPastEvents(data);
      });
  }, []);

  return (
    <aside className="club-notes" id="announcements" aria-labelledby="club-notes-title">
      <div className="club-notes-heading">
        <p className="section-kicker">CLUB NOTES / PUBLIC UPDATES</p>
        <h3 id="club-notes-title">Announcements</h3>
      </div>
      <div className="club-notes-list" id="public-announcements" aria-live="polite">
        {announcements.length === 0 && <p className="club-notes-empty">No public announcements yet.</p>}
        {announcements.map((announcement) => (
          <article className="club-note" key={announcement.id}>
            <time dateTime={announcement.published_at}>
              {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(announcement.published_at))}
            </time>
            <h4>{announcement.title}</h4>
            <p>{announcement.body}</p>
          </article>
        ))}
      </div>
    </aside>
  );
}

function CopyEmail() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText("hackathon@stjohn.edu.et");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };
  return (
    <>
      <button type="button" className="copy-email-btn" onClick={copy} aria-label="Copy email address">
        {copied ? "COPIED ✓" : "COPY"}
      </button>
      <div className={`copy-toast${copied ? " show" : ""}`} role="status">Email copied to clipboard</div>
    </>
  );
}

export default function HomeContent() {
  const [hackathons, setHackathons] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [announcements, setAnnouncements] = useState([onlineHackathonAnnouncement]);
  const [pastEvents, setPastEvents] = useState([]);
  const [year, setYear] = useState(2026);

  useEffect(() => {
    let alive = true;
    Promise.all([loadItems("/data/hackathons.json", "hackathon"), loadItems("/data/projects.json", "project")])
      .then(([h, p]) => {
        if (!alive) return;
        setHackathons(h);
        setProjects(p);
        setLoading(false);
      });
    setYear(new Date().getFullYear());
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const db = getSupabase();
    if (!db) return;
    let alive = true;
    const channel = db
      .channel("student-projects-home")
      .on("postgres_changes", { event: "*", schema: "public", table: "student_projects" }, async () => {
        const updated = await loadItems("/data/projects.json", "project");
        if (alive) setProjects(updated);
      })
      .subscribe();
    return () => {
      alive = false;
      db.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const db = getSupabase();
    if (!db) return;
    db.from("announcements")
      .select("id,title,body,published_at,image_url,external_url")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(4)
      .then(({ data, error }) => {
        if (!error) setAnnouncements([onlineHackathonAnnouncement, ...(data || []).filter((item) => item.id !== onlineHackathonAnnouncement.id)]);
      });
  }, []);

  useEffect(() => {
    const db = getSupabase();
    if (!db) return;
    db.from("hackathons")
      .select("id,slug,title,theme,description,starts_at")
      .eq("status", "published")
      .lt("starts_at", new Date().toISOString())
      .order("starts_at", { ascending: false })
      .limit(6)
      .then(({ data, error }) => {
        if (!error && Array.isArray(data)) setPastEvents(data);
      });
  }, []);

  return (
    <main id="main-content">
      <section className="hero page-section" id="intro" data-section-number="01" data-section-title="INTRO" aria-labelledby="hero-title">
        <div className="hero-inner">
          <Reveal className="hero-copy">
            <p className="eyebrow"><span>01</span> INTRODUCTION <i /> STUDENT-LED / ST. JOHN&apos;S</p>
            <h1 id="hero-title">Where <em>YOU</em><br />make cool<br />stuff.</h1>
            <p className="hero-description">By students, for students. A place to experiment, build cool stuff, and learn by making — together.</p>
            <div className="hero-actions">
              <Link className="button button-orange" href="/register">Join / Participate <span>↗</span></Link>
              <Link className="text-link" href="#take-part">Find a challenge <span>↓</span></Link>
            </div>
            <div className="hero-footnote"><span>NO PERFECT IDEA REQUIRED</span><span>ADDIS ABABA, ETHIOPIA</span></div>
          </Reveal>
          <Reveal className="hero-visual" delay={120}>
            <div className="visual-overline"><span>FIELD NOTES / STJHC</span><span>01—06</span></div>
            <figure className="hero-photo">
              <img src="https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1400&q=82" alt="Close-up of a printed circuit board and electronic components" />
              <figcaption><span>CURIOUS MINDS</span><span>SHARED WORK <b>↗</b></span></figcaption>
            </figure>
            <span className="photo-stamp" aria-hidden="true">MAKE<br />A START</span>
            <div className="visual-caption"><span>IDEA → EXPERIMENT</span><span>THEN SEE WHAT WORKS</span></div>
            <span className="visual-cross" aria-hidden="true">+</span>
          </Reveal>
        </div>
        <div className="hero-baseline"><span>ST. JOHN&apos;S HACKATHON CLUB</span><Link href="#take-part">SCROLL TO EXPLORE <span>↓</span></Link></div>
        <div className="maker-wordstrip" aria-label="Make, experiment, share, repeat"><span>MAKE</span><i>✳</i><span>EXPERIMENT</span><i>✳</i><span>SHARE</span><i>✳</i><span>REPEAT</span><i>✳</i><span>MAKE</span></div>
      </section>

      <section className="hackathon-section page-section" id="take-part" data-section-number="02" data-section-title="HACKATHONS" aria-labelledby="hackathons-title">
        <div className="section-wrap">
          <Reveal className="section-heading dark-heading">
            <div className="section-marker"><span>02</span><i /><b>ACTIVE HACKATHONS</b></div>
            <h2 id="hackathons-title">Find your next <em>challenge.</em></h2>
            <p>Explore current and upcoming challenges. Each event has its own brief, guidelines, and registration details.</p>
          </Reveal>
          <div className="hackathon-feature-wrap">
            {loading ? <div className="hackathon-feature-loading" aria-label="Loading current challenge" /> : hackathons.length > 0 ? (
              <Carousel name="hackathons" items={hackathons} loading={loading} emptyState={emptyHackathons} renderCard={(item) => <HackathonCard key={item.id || item.href} item={item} />} />
            ) : emptyHackathons}
          </div>
        </div>
      </section>

      <section className="project-section page-section" id="projects" data-section-number="03" data-section-title="PROJECTS" aria-labelledby="projects-title">
        <div className="section-wrap">
          <Reveal className="section-heading project-heading">
            <div className="section-marker"><span>03</span><i /><b>PROJECT SHOWCASE</b></div>
            <h2 id="projects-title">Made here.<br /><em>Shared here.</em></h2>
            <p>See what students are building. A home for real student projects, the people behind them, and the tools they used.</p>
            <span className="maker-sticker maker-sticker-projects">WIP IS WELCOME <b>↗</b></span>
          </Reveal>
          <div className="cards-only-marquee">
            <Carousel name="projects" items={projects} loading={loading} emptyState={emptyProjects} renderCard={(item) => <ProjectCard key={item.href} item={item} />} />
          </div>
          <div className="projects-cta home-projects-cta">
            <div><p className="section-kicker">BUILT SOMETHING?</p><h3>Share it with the club.</h3></div>
            <Link className="button button-orange" href="/share">Share your work <span>↗</span></Link>
          </div>
        </div>
      </section>

      <section className="news-section page-section" id="news" data-section-number="04" data-section-title="NEWS" aria-labelledby="news-title">
        <div className="section-wrap">
          <Reveal className="section-heading news-heading">
            <div className="section-marker"><span>04</span><i /><b>NEWS &amp; ARCHIVE</b></div>
            <h2 id="news-title">What&apos;s <em>happening?</em></h2>
            <p>Announcements, event updates, and completed challenges from the St. John Hackathon Club.</p>
          </Reveal>
          <div className="news-grid" aria-live="polite">
            {announcements.length ? announcements.map((announcement) => (
              <article className="news-card" key={announcement.id}>
                <time dateTime={announcement.published_at}>{new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(announcement.published_at))}</time>
                {announcement.image_url && <img className="news-card-image" src={announcement.image_url} alt="" loading="lazy" />}
                <h3>{announcement.title}</h3><p>{announcement.body}</p>
                {announcement.external_url && <a href={announcement.external_url} target="_blank" rel="noopener noreferrer">Read more ↗</a>}
                <span className="news-card-mark" aria-hidden="true">↗</span>
              </article>
            )) : <div className="news-empty"><span>STJHC / NEWSROOM</span><h3>No news published yet.</h3><p>When the club posts an update, it will appear here.</p></div>}
          </div>
          <div className="past-events-section" id="past-events">
            <div className="section-wrap">
              <Reveal className="section-heading past-events-heading">
                <div className="section-marker"><span>—</span><i /><b>COMPLETED CHALLENGES</b></div>
                <h3 id="past-events-title">Past <em>events.</em></h3>
                <p>Only published events with a recorded start date in the past appear here.</p>
              </Reveal>
              <div className="past-events-grid">
                {pastEvents.length ? pastEvents.map((event) => (
                  <Link className="past-event-card" key={event.id} href={event.slug ? '/hackathons/' + event.slug : '/item?kind=hackathon&id=' + encodeURIComponent(event.id)}>
                    <span className="past-event-date">{new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(event.starts_at))}</span>
                    <span className="past-event-theme">{event.theme || "ST. JOHN HACKATHON CLUB"}</span>
                    <h3>{event.title}</h3><p>{event.description}</p><span className="past-event-link">VIEW EVENT <b>↗</b></span>
                  </Link>
                )) : <div className="past-events-empty"><span>ARCHIVE / 001</span><h3>The archive is waiting.</h3><p>There are no past events published yet. Completed events will appear here once their dates and details are published.</p></div>}
              </div>
              <div className="records-quick-links"><Link href="/calendar">View hackathon calendar ↗</Link><Link href="/winners">Browse winners archive ↗</Link></div>
            </div>
          </div>
        </div>
      </section>

      <section className="community-section page-section" id="how-we-work" data-section-number="05" data-section-title="HOW WE WORK" aria-labelledby="community-title">
        <div className="section-wrap">
          <Reveal className="community-top">
            <div className="section-marker"><span>05</span><i /><b>HOW WE WORK</b></div>
            <h2 id="community-title">Learn by <em>making.</em></h2>
            <p>We run student-led challenges, help students turn ideas into prototypes, and make space to share projects. You do not need a finished idea or a full skill set to start.</p>
            <span className="maker-sticker maker-sticker-community">NO GATEKEEPING. JUST MAKING.</span>
          </Reveal>
          <div className="capability-list" aria-label="What members do">
            {[["//", "Join a challenge", "Turn a shared prompt into a prototype with a team."], ["⌘", "Build software and hardware", "Try apps, websites, circuits, robots, and physical prototypes."], ["↗", "Experiment with technology", "Explore tools, test assumptions, and learn by making."], ["↗", "Collaborate and share", "Work across different skills, then show how the idea took shape."]].map(([symbol, title, text], index) => (
              <Reveal key={title} className="capability-row" delay={index * 70}>
                <span className={`capability-symbol${index === 1 || index === 3 ? " capability-symbol-orange" : ""}${index === 2 ? " capability-symbol-green" : ""}`} aria-hidden="true">{symbol}</span>
                <div><h3>{title}</h3><p>{text}</p></div><span className="capability-arrow" aria-hidden="true">↗</span>
              </Reveal>
            ))}
          </div>
          <div className="starter-resources" aria-labelledby="resources-title">
            <div className="resources-heading"><p className="section-kicker">A FEW PLACES TO BEGIN</p><h3 id="resources-title">Useful open resources</h3></div>
            <a href="https://docs.arduino.cc/" target="_blank" rel="noreferrer"><span>HARDWARE / ELECTRONICS</span><strong>Arduino Docs</strong><b>↗</b></a>
            <a href="https://developer.mozilla.org/en-US/docs/Learn_web_development" target="_blank" rel="noreferrer"><span>WEB / DEVELOPMENT</span><strong>MDN Learn</strong><b>↗</b></a>
            <a href="https://github.com/skills/introduction-to-github" target="_blank" rel="noreferrer"><span>TOOLS / COLLABORATION</span><strong>GitHub Skills</strong><b>↗</b></a>
          </div>
          <div className="work-steps" aria-label="A way to work together">
            {[["START WITH CURIOSITY", "Notice a question.", "Look for something worth understanding or making easier."], ["FIND ANOTHER VIEW", "Bring people in.", "Pair different interests and skills around the same problem."], ["MAKE IT VISIBLE", "Try a first version.", "Build enough to get feedback, then decide what to change."], ["LEAVE THE DOOR OPEN", "Share what you learn.", "Show the work, keep the useful parts, and help someone else start."]].map(([label, title, text], index) => (
              <Reveal className="work-step" key={title} delay={index * 70}><span>{label}</span><h3>{title}</h3><p>{text}</p></Reveal>
            ))}
          </div>
          <div className="skill-band"><span>CODE</span><i>+</i><span>DESIGN</span><i>+</i><span>RESEARCH</span><i>+</i><span>STORY</span><i>+</i><span>QUESTIONS</span></div>
          <div className="faq-block" aria-labelledby="faq-title">
            <div className="faq-heading"><p className="section-kicker">GOOD TO KNOW</p><h3 id="faq-title">A few first questions.</h3></div>
            {[["Do I need coding experience?", "No. Beginners are welcome. Any activity-specific prerequisites should be shared with that activity."], ["Can I build with a team?", "Collaboration is part of the club. Team arrangements can differ by project or challenge, so check the details when an activity is announced."], ["Can I work on hardware?", "Yes. Electronics and physical prototypes fit the club’s project focus. Confirm equipment and workspace availability with the organizers before planning around specific tools."], ["Who can participate in a hackathon?", "Eligibility can depend on the specific event. It will be stated in the confirmed event brief."]].map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
          </div>
          <div className="join-section" id="get-involved">
            <div className="join-panel">
              <div className="section-marker join-marker"><span>↗</span><i /><b>GET INVOLVED</b></div>
              <Reveal className="join-content"><h2>Start where<br /><em>you are.</em></h2><p>Curious about building with other students? Tell us what you’d like to explore and take the first step.</p><Link className="button button-dark" href="/register">Join / Participate <span>↗</span></Link></Reveal>
              <div className="join-side-note"><span>NO EXPERIENCE REQUIRED</span><i /><span>JUST BRING CURIOSITY</span></div><span className="join-mark" aria-hidden="true">STJ<br />HC<span>+</span></span>
            </div>
          </div>
        </div>
      </section>

      <section className="contact-section page-section" id="contact" data-section-number="06" data-section-title="CONTACT" aria-labelledby="contact-title">
        <div className="contact-panel">
          <div className="section-marker contact-marker"><span>06</span><i /><b>CONTACT</b></div>
          <div className="contact-copy"><h2 id="contact-title">Have an <em>idea?</em></h2><p>Write to the club and tell us what you’re curious about.</p></div>
          <a className="contact-email" href="mailto:hackathon@stjohn.edu.et">hackathon@stjohn.edu.et <span>↗</span></a>
          <CopyEmail />
        </div>
      </section>
    </main>
  );
}
