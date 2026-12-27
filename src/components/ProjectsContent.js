"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Carousel, { ProjectCard } from "./Carousel";
import Reveal from "./Reveal";
import { loadItems, emptyProjects } from "./HomeContent";
import { getSupabase } from "@/lib/supabase";

export default function ProjectsContent() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      const items = await loadItems("/data/projects.json", "project");
      if (!alive) return;
      setProjects(items);
      setLoading(false);
    };
    refresh();
    const db = getSupabase();
    const channel = db
      ? db.channel("student-projects-page")
          .on("postgres_changes", { event: "*", schema: "public", table: "student_projects" }, refresh)
          .subscribe()
      : null;
    return () => {
      alive = false;
      if (db && channel) db.removeChannel(channel);
    };
  }, []);

  return (
    <main id="main-content">
      <section
        className="project-section page-section"
        id="projects"
        data-section-number="04"
        data-section-title="PROJECTS"
        aria-labelledby="projects-title"
      >
        <div className="section-wrap">
          <Reveal className="section-heading project-heading">
            <div className="section-marker">
              <span>04</span>
              <i />
              <b>PROJECTS</b>
            </div>
            <h2 id="projects-title">
              Made here.
              <br />
              <em>Shared here.</em>
            </h2>
            <p>
              A home for work made by club members: what it does, how it came
              together, and the people behind it.
            </p>
          </Reveal>

          <div className="dedicated-carousel">
            <Carousel
              name="projects"
              items={projects}
              loading={loading}
              emptyState={emptyProjects}
              renderCard={(item) => <ProjectCard key={item.href} item={item} />}
            />
          </div>

          <div className="projects-kinds" aria-labelledby="projects-kinds-title">
            <div className="projects-kinds-heading">
              <p className="section-kicker">WHAT GETS BUILT</p>
              <h3 id="projects-kinds-title">Every kind of making.</h3>
            </div>
            <div className="projects-kinds-grid">
              {[
                [
                  "SOFTWARE",
                  "Apps, websites, bots, and tools that solve small real problems.",
                ],
                [
                  "HARDWARE",
                  "Circuits, sensors, robots, and physical prototypes built from parts.",
                ],
                [
                  "EXPERIMENTS",
                  "Little tests that answer “what happens if…?” — and teach us something.",
                ],
              ].map(([title, text], index) => (
                <Reveal className="projects-kind-card" key={title} delay={index * 70}>
                  <span aria-hidden="true">{index === 0 ? "</>" : index === 1 ? "⚡" : "?"}</span>
                  <h4>{title}</h4>
                  <p>{text}</p>
                </Reveal>
              ))}
            </div>
          </div>

          <div className="projects-featured" aria-labelledby="projects-featured-title">
            <div className="projects-featured-copy">
              <p className="section-kicker">FROM IDEA TO PROTOTYPE</p>
              <h3 id="projects-featured-title">
                It starts smaller
                <br />
                than you think.
              </h3>
              <p>
                Most club projects begin as a notebook sketch or a one-line
                question. A first version is enough to get feedback — and the
                story of how it came together is part of sharing it.
              </p>
              <Link className="text-link" href="/community">
                See how we work <span>→</span>
              </Link>
            </div>
            <ol className="projects-featured-steps">
              {[
                ["01", "SKETCH", "Write down the idea and the problem it answers."],
                ["02", "BUILD", "Make the smallest version that can be tried."],
                ["03", "SHARE", "Show it, get feedback, and keep iterating."],
              ].map(([num, title, text]) => (
                <li key={num}>
                  <span>{num}</span>
                  <div>
                    <h4>{title}</h4>
                    <p>{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="projects-cta">
            <div>
              <p className="section-kicker">HAVE SOMETHING IN MIND?</p>
              <h3>Bring it to the club.</h3>
            </div>
            <Link className="button button-orange" href="/register">
              Join the club <span>↗</span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}