"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Carousel, { HackathonCard, ProjectCard } from "./Carousel";
import Reveal from "./Reveal";
import { getSupabase } from "@/lib/supabase";

export async function loadItems(source, kind) {
  const db = getSupabase();
  if (db) {
    const table = kind === "hackathon" ? "hackathons" : "projects";
    const columns =
      kind === "hackathon"
        ? "id,title,theme,description,starts_at"
        : "id,title,description,preview_url,technologies";
    let query = db.from(table).select(columns).eq("status", "published");
    if (kind === "project") query = query.eq("visibility", "public");
    query =
      kind === "hackathon"
        ? query.order("starts_at", { ascending: true })
        : query.order("created_at", { ascending: false });
    const { data, error } = await query;
    if (!error && Array.isArray(data)) {
      return data.map((record) => ({
        title: record.title,
        description: record.description,
        category: kind === "hackathon" ? "HACKATHON" : "MEMBER PROJECT",
        href: `/item?kind=${kind}&id=${encodeURIComponent(record.id)}`,
        ...(kind === "hackathon"
          ? {
              theme: record.theme || "CLUB CHALLENGE",
              meta: record.starts_at
                ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(record.starts_at))
                : "DETAILS IN EVENT BRIEF",
            }
          : {
              image: record.preview_url || undefined,
              imageAlt: record.title ? `${record.title} project preview` : "Project preview",
              imageLabel: "PROJECT PREVIEW",
              technologies: record.technologies || [],
            }),
      }));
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
      <p>Member projects will appear here when they are ready to share, with a preview, the tools used, and a page for the full story.</p>
      <span className="empty-rule">NO MADE-UP WORK. JUST SPACE TO GROW.</span>
    </div>
  </article>
);

export function Announcements() {
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    const db = getSupabase();
    if (!db) return;
    db.from("announcements")
      .select("id,title,body,published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(4)
      .then(({ data, error }) => {
        if (!error && data?.length) setAnnouncements(data);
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
  const [announcements, setAnnouncements] = useState([]);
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
    db.from("announcements")
      .select("id,title,body,published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(4)
      .then(({ data, error }) => {
        if (!error && data?.length) setAnnouncements(data);
      });
  }, []);

  return (
    <main id="main-content">
      <section className="hero page-section hero-hc" id="intro" data-section-number="01" data-section-title="INTRO" aria-labelledby="hero-title">
        <div className="hero-hc-deco hero-hc-deco-left" aria-hidden="true">
          <img src="https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=600&q=70" alt="" />
          <img src="https://images.unsplash.com/photo-1504639725590-34d0984388bd?auto=format&fit=crop&w=600&q=70" alt="" />
          <img src="https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?auto=format&fit=crop&w=600&q=70" alt="" />
        </div>
        <div className="hero-hc-deco hero-hc-deco-right" aria-hidden="true">
          <img src="https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=600&q=70" alt="" />
          <img src="https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=600&q=70" alt="" />
          <img src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=70" alt="" />
        </div>

        <div className="hero-hc-inner">
          <Reveal className="hero-hc-copy">
            <h1 id="hero-title" className="hero-hc-title">
              Where <span className="hero-hc-rainbow">students</span>
              <br />
              make cool stuff.
            </h1>
            <p className="hero-hc-sub">
              St. John&apos;s Hackathon Club is a student community for exploring,
              collaborating, and building things that don&apos;t exist yet.
            </p>
            <div className="hero-hc-cta-row">
              <Link className="hero-hc-cta" href="/register">
                Join the club <span>→</span>
              </Link>
              <Link className="hero-hc-cta-ghost" href="/share-your-work">
                Share your work
              </Link>
            </div>
            <p className="hero-hc-note">
              For curious students at St. John&apos;s. Beginners welcome.
            </p>
          </Reveal>

          <Reveal className="hero-hc-card" delay={120}>
            <div className="hero-hc-card-top">
              <span className="hero-hc-card-stamp">STJHC / OPEN CALL</span>
              <span className="hero-hc-card-pin" aria-hidden="true">●</span>
            </div>
            <p className="hero-hc-card-line">You,</p>
            <p className="hero-hc-card-line hero-hc-card-line-strong">
              a student with a question
            </p>
            <p className="hero-hc-card-line">somewhere in Addis Ababa</p>
            <p className="hero-hc-card-body">
              Bring an idea, learn by making, and ship something small and real.
            </p>
            <Link className="hero-hc-card-btn" href="/register">
              Get started <span>→</span>
            </Link>
          </Reveal>
        </div>

        <div className="hero-hc-baseline">
          <span>ST. JOHN&apos;S HACKATHON CLUB</span>
          <span>ADDIS ABABA, ETHIOPIA</span>
        </div>
      </section>

      <section className="club-section page-section" id="the-club" data-section-number="02" data-section-title="THE CLUB" aria-labelledby="club-title">
        <div className="section-wrap">
          <Reveal className="section-heading club-heading">
            <div className="section-marker"><span>02</span><i /><b>THE CLUB</b></div>
            <h2 id="club-title">What happens<br /><em>here?</em></h2>
            <p>Students take part in hackathons, build software and hardware, experiment with tools, collaborate across interests, and share what they learn along the way.</p>
          </Reveal>
          <div className="capability-list" aria-label="What members do">
            {[
              ["//", "Join a challenge", "Turn a shared prompt into a prototype with a team."],
              ["⌘", "Build software and hardware", "Try apps, websites, circuits, robots, and physical prototypes."],
              ["↗", "Experiment with technology", "Explore tools, test assumptions, and learn by making."],
              ["↗", "Collaborate and share", "Work across different skills, then show how the idea took shape."],
            ].map(([symbol, title, text], index) => (
              <Reveal key={title} className="capability-row" delay={index * 70}>
                <span className={`capability-symbol${index === 1 || index === 3 ? " capability-symbol-orange" : ""}${index === 2 ? " capability-symbol-green" : ""}`} aria-hidden="true">{symbol}</span>
                <div><h3>{title}</h3><p>{text}</p></div>
                <span className="capability-arrow" aria-hidden="true">↗</span>
              </Reveal>
            ))}
          </div>
          <div className="starter-resources" aria-labelledby="resources-title">
            <div className="resources-heading"><p className="section-kicker">A FEW PLACES TO BEGIN</p><h3 id="resources-title">Useful open resources</h3></div>
            <a href="https://docs.arduino.cc/" target="_blank" rel="noreferrer"><span>HARDWARE / ELECTRONICS</span><strong>Arduino Docs</strong><b>↗</b></a>
            <a href="https://developer.mozilla.org/en-US/docs/Learn_web_development" target="_blank" rel="noreferrer"><span>WEB / DEVELOPMENT</span><strong>MDN Learn</strong><b>↗</b></a>
            <a href="https://github.com/skills/introduction-to-github" target="_blank" rel="noreferrer"><span>TOOLS / COLLABORATION</span><strong>GitHub Skills</strong><b>↗</b></a>
          </div>
        </div>
      </section>

      <section className="hackathon-section page-section" id="hackathons" data-section-number="03" data-section-title="HACKATHONS" aria-labelledby="hackathons-title">
        <div className="section-wrap">
          <Reveal className="section-heading dark-heading">
            <div className="section-marker"><span>03</span><i /><b>HACKATHONS</b></div>
            <h2 id="hackathons-title">A question.<br /><em>Many ways in.</em></h2>
            <p>Shared challenges make room to collaborate, try a tool, and learn by building. Confirmed briefs will appear here.</p>
          </Reveal>
          <Carousel
            name="hackathons"
            items={hackathons}
            loading={loading}
            emptyState={emptyHackathons}
            renderCard={(item) => <HackathonCard key={item.href} item={item} />}
          />
          <aside className="club-notes" id="announcements" aria-labelledby="club-notes-title">
            <div className="club-notes-heading"><p className="section-kicker">CLUB NOTES / PUBLIC UPDATES</p><h3 id="club-notes-title">Announcements</h3></div>
            <div className="club-notes-list" id="public-announcements" aria-live="polite">
              {announcements.length === 0 && <p className="club-notes-empty">No public announcements yet.</p>}
              {announcements.map((announcement) => (
                <article className="club-note" key={announcement.id}>
                  <time dateTime={announcement.published_at}>{new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(announcement.published_at))}</time>
                  <h4>{announcement.title}</h4>
                  <p>{announcement.body}</p>
                </article>
              ))}
            </div>
          </aside>
        </div>
      </section>

      <section className="project-section page-section" id="projects" data-section-number="04" data-section-title="PROJECTS" aria-labelledby="projects-title">
        <div className="section-wrap">
          <Reveal className="section-heading project-heading">
            <div className="section-marker"><span>04</span><i /><b>PROJECTS</b></div>
            <h2 id="projects-title">Made here.<br /><em>Shared here.</em></h2>
            <p>A home for work made by club members: what it does, how it came together, and the people behind it.</p>
          </Reveal>
          <Carousel
            name="projects"
            items={projects}
            loading={loading}
            emptyState={emptyProjects}
            renderCard={(item) => <ProjectCard key={item.href} item={item} />}
          />
        </div>
      </section>

      <section className="community-section page-section" id="community" data-section-number="05" data-section-title="COMMUNITY" aria-labelledby="community-title">
        <div className="section-wrap">
          <Reveal className="community-top">
            <div className="section-marker"><span>05</span><i /><b>HOW WE WORK</b></div>
            <h2 id="community-title">You don’t need a full idea<br />or a full skill set.</h2>
            <p>Bring what you know. Find people who know something different. Make a small version, see what happens, and learn from it.</p>
          </Reveal>
          <div className="work-steps" aria-label="A way to work together">
            {[
              ["START WITH CURIOSITY", "Notice a question.", "Look for something worth understanding or making easier."],
              ["FIND ANOTHER VIEW", "Bring people in.", "Pair different interests and skills around the same problem."],
              ["MAKE IT VISIBLE", "Try a first version.", "Build enough to get feedback, then decide what to change."],
              ["LEAVE THE DOOR OPEN", "Share what you learn.", "Show the work, keep the useful parts, and help someone else start."],
            ].map(([label, title, text], index) => (
              <Reveal className="work-step" key={title} delay={index * 70}>
                <span>{label}</span><h3>{title}</h3><p>{text}</p>
              </Reveal>
            ))}
          </div>
          <div className="skill-band"><span>CODE</span><i>+</i><span>DESIGN</span><i>+</i><span>RESEARCH</span><i>+</i><span>STORY</span><i>+</i><span>QUESTIONS</span></div>
          <div className="faq-block" aria-labelledby="faq-title">
            <div className="faq-heading"><p className="section-kicker">GOOD TO KNOW</p><h3 id="faq-title">A few first questions.</h3></div>
            {[
              ["Do I need coding experience?", "No. Beginners are welcome. Any activity-specific prerequisites should be shared with that activity."],
              ["Can I build with a team?", "Collaboration is part of the club. Team arrangements can differ by project or challenge, so check the details when an activity is announced."],
              ["Can I work on hardware?", "Yes. Electronics and physical prototypes fit the club’s project focus. Confirm equipment and workspace availability with the organizers before planning around specific tools."],
              ["Who can participate in a hackathon?", "Eligibility can depend on the specific event. It will be stated in the confirmed event brief."],
            ].map(([question, answer]) => (
              <details key={question}><summary>{question}</summary><p>{answer}</p></details>
            ))}
          </div>
        </div>
      </section>

      <section className="join-section page-section" id="get-involved" data-section-number="06" data-section-title="GET INVOLVED" aria-labelledby="join-title">
        <div className="join-panel">
          <div className="section-marker join-marker"><span>06</span><i /><b>GET INVOLVED</b></div>
          <Reveal className="join-content">
            <h2 id="join-title">Start where<br /><em>you are.</em></h2>
            <p>Curious about building with other students? Tell us what you’d like to explore and take the first step.</p>
            <Link className="button button-dark" href="/register">Join / Participate <span>↗</span></Link>
          </Reveal>
          <div className="join-side-note"><span>NO EXPERIENCE REQUIRED</span><i /><span>JUST BRING CURIOSITY</span></div>
          <span className="join-mark" aria-hidden="true">STJ<br />HC<span>+</span></span>
        </div>
      </section>

      <section className="contact-section page-section" id="contact" data-section-number="07" data-section-title="CONTACT" aria-labelledby="contact-title">
        <div className="contact-panel">
          <div className="section-marker contact-marker"><span>07</span><i /><b>CONTACT</b></div>
          <div className="contact-copy">
            <h2 id="contact-title">Have a question<br /><em>or an idea?</em></h2>
            <p>Write to the club and tell us what you’re curious about.</p>
          </div>
          <a className="contact-email" href="mailto:hackathon@stjohn.edu.et">hackathon@stjohn.edu.et <span>↗</span></a>
          <CopyEmail />
        </div>
      </section>
    </main>
  );
}
