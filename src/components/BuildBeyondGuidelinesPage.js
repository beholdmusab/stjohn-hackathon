import Link from "next/link";

const categories = [
  "Software applications and websites",
  "Hardware and electronics projects",
  "Embedded systems and IoT projects",
  "AI-powered applications",
  "Robotics and automation projects",
  "Creative technology experiments",
  "Projects combining hardware and software",
];
const rules = [
  "Projects must be created by the participating students.",
  "Both individual and team participation are allowed.",
  "AI tools, coding assistants, libraries, frameworks, and open-source resources are permitted.",
  "Participants must be able to explain how their projects work.",
  "Existing projects may be used as inspiration, but submissions must demonstrate meaningful original work.",
  "Projects must be functional or have a clearly demonstrated prototype.",
  "Participants must provide a project description and relevant documentation.",
  "Software projects should include a live demonstration link or a working demonstration.",
  "Hardware projects should include photographs or videos demonstrating the prototype.",
  "GitHub repositories or equivalent documentation should be provided where applicable.",
  "Plagiarism, falsely claiming another person's work, and misleading project demonstrations are prohibited.",
  "Judges' decisions are final.",
];
const judging = [
  ["Creativity and originality", 25],
  ["Functionality and execution", 25],
  ["Usefulness and real-world impact", 25],
  ["Technical complexity", 15],
  ["Presentation and documentation", 10],
];

export default function BuildBeyondGuidelinesPage() {
  return (
    <main className="event-page build-beyond-page" id="main-content">
      <section className="event-hero">
        <div className="event-container">
          <div className="event-eyebrow"><span>STJHC / BUILD BEYOND</span><i /><span>OFFICIAL GUIDELINES</span></div>
          <div className="event-hero-grid">
            <div className="event-hero-copy">
              <p className="event-kicker">THE RULES OF THE BUILD</p>
              <h1>Build <em>honestly.</em></h1>
              <p className="build-beyond-tagline">Turn ideas into reality.</p>
              <p className="build-beyond-description">These guidelines apply to BUILD BEYOND, our open-ended hardware and software hackathon. The same judging standards apply to physical and digital projects.</p>
              <div className="event-hero-actions">
                <Link className="event-primary-button" href="/hackathons/build-beyond/register">Registration <span>↗</span></Link>
                <Link className="event-text-link" href="/hackathons/build-beyond">Event overview <span>↗</span></Link>
              </div>
            </div>
            <aside className="event-prize-panel build-beyond-prize-panel" aria-label="BUILD BEYOND prize pool">
              <p>BUILD BEYOND PRIZE POOL</p>
              <div className="event-prize-total">$30<span>subscription value · not cash</span></div>
              <div className="event-prize-line"><b>$15</b><span>1st Place</span></div>
              <div className="event-prize-line"><b>$10</b><span>2nd Place</span></div>
              <div className="event-prize-line"><b>$5</b><span>3rd Place</span></div>
              <small>Any available subscription of the winner&apos;s choice, within the allocated value. Not limited to AI or technology subscriptions.</small>
            </aside>
          </div>
        </div>
      </section>
      <div className="event-container event-body">
        <section className="event-content-section" id="what-can-you-build">
          <div className="event-section-label"><span>01</span><b>WHAT CAN YOU BUILD?</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">OPEN-ENDED / HARDWARE + SOFTWARE</p>
            <h2>Choose your<br /><em>building blocks.</em></h2>
            <div className="build-beyond-category-grid">{categories.map((category, index) => <article key={category}><span>{String(index + 1).padStart(2, "0")} / BUILD AREA</span><b>{category}</b></article>)}</div>
          </div>
        </section>
        <section className="event-content-section" id="rules">
          <div className="event-section-label"><span>02</span><b>COMPETITION RULES</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">MAKE IT YOURS. SHOW YOUR WORK.</p>
            <h2>Build honestly.<br /><em>Explain clearly.</em></h2>
            <div className="build-beyond-rules">{rules.map((rule, index) => <article className="build-beyond-rule" key={rule}><span>{String(index + 1).padStart(2, "0")}</span><p>{rule}</p></article>)}</div>
          </div>
        </section>
        <section className="event-content-section" id="submission">
          <div className="event-section-label"><span>03</span><b>WHAT TO SUBMIT</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">MAKE YOUR BUILD EASY TO REVIEW</p>
            <h2>Show the work.<br /><em>Tell the story.</em></h2>
            <ul className="event-checklist">
              <li><b>Project name and description</b><span>What you built, who it is for, and what it does.</span></li>
              <li><b>Problem and solution</b><span>The need you are addressing and how your project responds.</span></li>
              <li><b>Working demonstration</b><span>A live demo or walkthrough video for software, or clear photos/video of a hardware prototype.</span></li>
              <li><b>Source code or technical documentation</b><span>A repository, circuit/design files, or equivalent documentation where applicable.</span></li>
              <li><b>Tools and contribution note</b><span>Important tools and AI tools used, plus each team member&apos;s contribution.</span></li>
            </ul>
          </div>
        </section>
        <section className="event-content-section" id="event-details">
          <div className="event-section-label"><span>04</span><b>EVENT DETAILS</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">THE IMPORTANT INFORMATION</p>
            <h2>Know the plan.<br /><em>Then build.</em></h2>
            <div className="event-schedule-grid">
              <article><span>01 / PROJECT TYPES</span><b>Hardware + software</b><p>Physical prototypes, digital products, and projects combining both are welcome.</p></article>
              <article><span>02 / PARTICIPATION</span><b>Individual or team</b><p>You can enter on your own or register with a team.</p></article>
              <article><span>03 / DATES</span><b>To be announced</b><p>The official opening date, build period, and submission deadline will be published here.</p></article>
              <article><span>04 / FINAL SHOWCASE</span><b>To be announced</b><p>Final presentation and judging arrangements will be shared by the organizers.</p></article>
            </div>
          </div>
        </section>
        <section className="event-content-section" id="judging">
          <div className="event-section-label"><span>05</span><b>JUDGING CRITERIA</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">FAIR TO HARDWARE AND SOFTWARE</p>
            <h2>What matters<br /><em>most.</em></h2>
            <p className="event-body-copy">The same criteria are used for every project type. Judges consider how well the idea is executed in its own context, whether it is a physical prototype or a software product.</p>
            <div className="build-beyond-scoring">{judging.map(([label, weight]) => <div className="build-beyond-score-row" key={label}><span>{label}</span><b>{weight}%</b></div>)}</div>
            <div className="build-beyond-score-total"><span>TOTAL</span><span>100%</span></div>
          </div>
        </section>
        <div className="event-back-row"><Link href="/hackathons/build-beyond">← Event overview</Link><Link href="/hackathons/build-beyond/register">Register ↗</Link><Link href="/#hackathons">All hackathons</Link></div>
      </div>
    </main>
  );
}
