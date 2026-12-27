"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Carousel, { HackathonCard } from "./Carousel";
import Reveal from "./Reveal";
import { loadItems, emptyHackathons, Announcements } from "./HomeContent";

export default function HackathonsContent() {
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    loadItems("/data/hackathons.json", "hackathon").then((items) => {
      if (!alive) return;
      setHackathons(items);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <main id="main-content">
      <section
        className="hackathon-section page-section"
        id="hackathons"
        data-section-number="03"
        data-section-title="HACKATHONS"
        aria-labelledby="hackathons-title"
      >
        <div className="section-wrap">
          <Reveal className="section-heading dark-heading">
            <div className="section-marker">
              <span>03</span>
              <i />
              <b>HACKATHONS</b>
            </div>
            <h2 id="hackathons-title">
              A question.
              <br />
              <em>Many ways in.</em>
            </h2>
            <p>
              BUILD BEYOND is our featured open-ended hardware and software challenge. Explore the brief, prizes, guidelines, and registration information.
            </p>
          </Reveal>

          <div className="dedicated-carousel">
            <Carousel
              name="hackathons"
              items={hackathons}
              loading={loading}
              emptyState={emptyHackathons}
              renderCard={(item) => <HackathonCard key={item.href} item={item} />}
            />
          </div>

          <div className="hackathon-how" aria-labelledby="hackathon-how-title">
            <div className="hackathon-how-heading">
              <p className="section-kicker">HOW A CHALLENGE WORKS</p>
              <h3 id="hackathon-how-title">From brief to build.</h3>
            </div>
            <div className="hackathon-how-grid">
              {[
                [
                  "01 / THE BRIEF",
                  "Read the challenge.",
                  "Every hackathon starts with a shared prompt: a problem or idea worth exploring together.",
                ],
                [
                  "02 / THE TEAM",
                  "Find your people.",
                  "Pair up with classmates who bring different skills — code, design, electronics, or storytelling.",
                ],
                [
                  "03 / THE BUILD",
                  "Make a first version.",
                  "Try something small and real. Test it, break it, and learn what works along the way.",
                ],
                [
                  "04 / THE SHOWCASE",
                  "Share what you made.",
                  "Present your prototype, explain what you learned, and keep the door open for the next team.",
                ],
              ].map(([label, title, text], index) => (
                <Reveal className="hackathon-how-card" key={title} delay={index * 70}>
                  <span>{label}</span>
                  <h4>{title}</h4>
                  <p>{text}</p>
                </Reveal>
              ))}
            </div>
          </div>

          <Announcements />

          <div className="hackathon-cta">
            <div>
              <p className="section-kicker">READY TO TAKE PART?</p>
              <h3>Bring a question. We’ll bring the space.</h3>
            </div>
            <Link className="button button-orange" href="/hackathons/build-beyond#register">
              Explore BUILD BEYOND <span>↗</span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}