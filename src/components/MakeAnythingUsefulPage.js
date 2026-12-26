import Link from "next/link";
import EventRegistrationForm from "@/components/EventRegistrationForm";

const judging = [
  ["01", "Usefulness", "Does the project address a real need or make a task meaningfully easier?"],
  ["02", "Execution", "Can people understand and try the prototype? Does the core idea work?"],
  ["03", "User experience", "Is it clear, accessible, and thoughtfully designed?"],
  ["04", "Originality", "Does the team bring its own thinking to the problem and solution?"],
  ["05", "The demo", "Can the team explain the problem, show what they built, and reflect on what they learned?"],
];

export const metadata = {
  title: "Make Anything Useful with AI | St. John's Hackathon Club",
  description: "The St. John's Hackathon Club challenge: make anything useful with AI. Read the event brief, guidelines, prizes, and registration details.",
};

export default function MakeAnythingUsefulPage() {
  return (
    <main className="event-page" id="main-content">
      <section className="event-hero">
        <div className="event-container">
          <div className="event-eyebrow"><span>STJHC / CHALLENGE 001</span><i /> <span>STUDENT HACKATHON</span></div>
          <div className="event-hero-grid">
            <div className="event-hero-copy">
              <p className="event-kicker">THE BRIEF IS LIVE</p>
              <h1>Make anything <em>useful</em> with AI.</h1>
              <p className="event-lede">Pick a problem worth solving. Use AI as part of your process. Build a prototype that makes something better, easier, or possible.</p>
              <div className="event-hero-actions">
                <a className="event-primary-button" href="#register">How to register <span>↘</span></a>
                <a className="event-text-link" href="#guidelines">Read the guidelines <span>↓</span></a>
              </div>
            </div>
            <aside className="event-prize-panel" aria-label="Thirty dollars worth of prizes">
              <p>THE PRIZE POOL</p>
              <div className="event-prize-total">$30<span> worth of AI-tool prizes</span></div>
              <div className="event-prize-line"><b>$20</b><span>Overall winner</span></div>
              <div className="event-prize-line"><b>$5</b><span>Best UI</span></div>
              <div className="event-prize-line"><b>$5</b><span>Best UX</span></div>
              <small>Prize values are for AI tools / subscriptions, not cash.</small>
            </aside>
          </div>
          <div className="event-facts">
            <div><span>FORMAT</span><b>Hybrid</b></div>
            <div><span>DURATION</span><b>2–3 days</b></div>
            <div><span>WHO</span><b>St. John&apos;s students</b></div>
            <div><span>AI TOOLS</span><b>Allowed</b></div>
          </div>
        </div>
      </section>

      <div className="event-container event-body">
        <section className="event-content-section" id="overview">
          <div className="event-section-label"><span>01</span><b>THE CHALLENGE</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">NOT ANOTHER SLIDE DECK.</p>
            <h2>Build something<br /><em>people can use.</em></h2>
            <p className="event-body-copy">This is an open-ended challenge. Your project can help with learning, everyday life, creativity, accessibility, school, or a problem you have noticed around you. The point is not to make the most complicated AI demo. It is to make something useful and show why it matters.</p>
            <div className="event-callout"><span>THE ONE RULE THAT MATTERS</span><b>Make it useful. Make it real. Show your work.</b></div>
          </div>
        </section>

        <section className="event-content-section" id="guidelines">
          <div className="event-section-label"><span>02</span><b>GUIDELINES</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">BE CREATIVE. BE RESPONSIBLE.</p>
            <h2>Build with AI.<br /><em>Think for yourself.</em></h2>
            <div className="event-guideline-grid">
              <article><span>01 / OPEN BRIEF</span><h3>Choose a real problem.</h3><p>Pick a problem you understand. Explain who it affects and what your project changes.</p></article>
              <article><span>02 / AI IS ALLOWED</span><h3>Use the tools that help.</h3><p>You may use AI tools, APIs, models, and coding assistants. You do not need to train a model from scratch.</p></article>
              <article><span>03 / MAKE A PROTOTYPE</span><h3>Show something working.</h3><p>A focused, testable prototype is better than a huge idea that never gets built.</p></article>
              <article><span>04 / OWN YOUR WORK</span><h3>Be transparent.</h3><p>Credit external assets and tools. Be ready to explain what you made and what AI helped you do.</p></article>
              <article><span>05 / RESPECT PEOPLE</span><h3>Build safely.</h3><p>Do not expose private information, impersonate people, or create tools intended to deceive or harm.</p></article>
              <article><span>06 / KEEP IT HONEST</span><h3>No copied submissions.</h3><p>Start from your own idea and work. You may learn from examples, but do not present someone else&apos;s project as yours.</p></article>
            </div>
          </div>
        </section>

        <section className="event-content-section" id="submission">
          <div className="event-section-label"><span>03</span><b>WHAT TO SUBMIT</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">MAKE IT EASY TO UNDERSTAND</p>
            <h2>Your project.<br /><em>And its story.</em></h2>
            <p className="event-body-copy">Your final submission should make it easy for someone else to understand the problem, try the result, and see how you used AI.</p>
            <ul className="event-checklist">
              <li><b>Project name</b><span>A short name people can remember.</span></li>
              <li><b>Problem and solution</b><span>What need are you addressing, and how does your project help?</span></li>
              <li><b>Working demo</b><span>A live link, video walkthrough, or in-person demonstration.</span></li>
              <li><b>Source code</b><span>A repository link where applicable, with setup notes if needed.</span></li>
              <li><b>AI usage note</b><span>Which AI tools you used and what they contributed.</span></li>
            </ul>
          </div>
        </section>

        <section className="event-content-section" id="judging">
          <div className="event-section-label"><span>04</span><b>JUDGING</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">WHAT MATTERS</p>
            <h2>Useful beats<br /><em>complicated.</em></h2>
            <div className="event-judging-list">
              {judging.map(([number, title, description]) => <article key={number}><span>{number}</span><div><h3>{title}</h3><p>{description}</p></div></article>)}
            </div>
          </div>
        </section>

        <section className="event-content-section" id="schedule">
          <div className="event-section-label"><span>05</span><b>EVENT DETAILS</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">PLAN AHEAD</p>
            <h2>Short sprint.<br /><em>Big ideas.</em></h2>
            <div className="event-schedule-grid">
              <article><span>01 / DURATION</span><b>2–3 days</b><p>A compact build-and-showcase event.</p></article>
              <article><span>02 / FORMAT</span><b>Hybrid</b><p>Work can happen remotely or in person.</p></article>
              <article><span>03 / FINALS</span><b>School hall</b><p>The final showcase takes place at St. John&apos;s.</p></article>
              <article><span>04 / DATES</span><b>To be announced</b><p>Exact dates, submission deadline, and session times will be published here.</p></article>
            </div>
          </div>
        </section>

        <section className="event-register-section event-register-form-section" id="register">
          <div className="event-register-intro">
            <p className="event-section-kicker">06 / GET IN</p>
            <h2>Got an idea?<br /><em>Let&apos;s build it.</em></h2>
            <p>Fill in the form to register for the challenge. You do not need an account. The organizers will review your application and follow up using your email.</p>
            <small>Open to St. John&apos;s students only. Team registration requires a team name.</small>
            <aside className="event-register-aside"><span>STJHC / QUESTIONS?</span><b>hackathon@stjohn.edu.et</b><a href="mailto:hackathon@stjohn.edu.et">Send a question ↗</a></aside>
          </div>
          <EventRegistrationForm />
        </section>

        <div className="event-back-row"><Link href="/#hackathons">← Back to hackathons</Link><span>ST. JOHN&apos;S HACKATHON CLUB / MAKE SOMETHING USEFUL.</span></div>
      </div>
    </main>
  );
}
