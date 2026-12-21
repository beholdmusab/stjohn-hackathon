"use client";

import Link from "next/link";
import Reveal from "./Reveal";

export default function CommunityContent() {
  return (
    <main id="main-content">
      <section
        className="community-section page-section"
        id="community"
        data-section-number="05"
        data-section-title="COMMUNITY"
        aria-labelledby="community-title"
      >
        <div className="section-wrap">
          <Reveal className="community-top">
            <div className="section-marker">
              <span>05</span>
              <i />
              <b>HOW WE WORK</b>
            </div>
            <h2 id="community-title">
              You don’t need a full idea
              <br />
              or a full skill set.
            </h2>
            <p>
              Bring what you know. Find people who know something different.
              Make a small version, see what happens, and learn from it.
            </p>
          </Reveal>

          <div className="work-steps" aria-label="A way to work together">
            {[
              ["START WITH CURIOSITY", "Notice a question.", "Look for something worth understanding or making easier."],
              ["FIND ANOTHER VIEW", "Bring people in.", "Pair different interests and skills around the same problem."],
              ["MAKE IT VISIBLE", "Try a first version.", "Build enough to get feedback, then decide what to change."],
              ["LEAVE THE DOOR OPEN", "Share what you learn.", "Show the work, keep the useful parts, and help someone else start."],
            ].map(([label, title, text], index) => (
              <Reveal className="work-step" key={title} delay={index * 70}>
                <span>{label}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </Reveal>
            ))}
          </div>

          <div className="skill-band">
            <span>CODE</span><i>+</i><span>DESIGN</span><i>+</i><span>RESEARCH</span><i>+</i><span>STORY</span><i>+</i><span>QUESTIONS</span>
          </div>

          <div className="community-extra-block" aria-labelledby="roles-title">
            <div className="community-extra-heading">
              <p className="section-kicker">WHO TAKES PART</p>
              <h3 id="roles-title">Every role matters.</h3>
            </div>
            <div className="skill-grid">
              {[
                ["THE CODERS", "Write the logic, wire things up, and make ideas actually run."],
                ["THE MAKERS", "Solder, prototype, and turn parts into something you can hold."],
                ["THE DESIGNERS", "Shape how it looks and feels so others can understand and use it."],
                ["THE STORYTELLERS", "Explain the why, present the work, and keep the notes that help the next person."],
              ].map(([title, text], index) => (
                <Reveal key={title} delay={index * 60}>
                  <article>
                    <h4>{title}</h4>
                    <p>{text}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>

          <div className="faq-block" aria-labelledby="faq-title">
            <div className="faq-heading">
              <p className="section-kicker">GOOD TO KNOW</p>
              <h3 id="faq-title">A few first questions.</h3>
            </div>
            {[
              ["Do I need coding experience?", "No. Beginners are welcome. Any activity-specific prerequisites should be shared with that activity."],
              ["Can I build with a team?", "Collaboration is part of the club. Team arrangements can differ by project or challenge, so check the details when an activity is announced."],
              ["Can I work on hardware?", "Yes. Electronics and physical prototypes fit the club’s project focus. Confirm equipment and workspace availability with the organizers before planning around specific tools."],
              ["Who can participate in a hackathon?", "Eligibility can depend on the specific event. It will be stated in the confirmed event brief."],
            ].map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>

          <div className="projects-cta">
            <div>
              <p className="section-kicker">READY TO START?</p>
              <h3>Take the first step.</h3>
            </div>
            <Link className="button button-orange" href="/register">
              Register your interest <span>↗</span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}