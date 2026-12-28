import Link from "next/link";
import BuildBeyondRegistrationForm from "@/components/BuildBeyondRegistrationForm";

const categories = ["Software applications and websites", "Hardware and electronics projects", "Embedded systems and IoT projects", "AI-powered applications", "Robotics and automation projects", "Creative technology experiments", "Projects combining hardware and software"];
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

export const metadata = {
  title: "BUILD BEYOND | St. John's Hackathon Club",
  description: "BUILD BEYOND — Turn ideas into reality. An open-ended hardware and software hackathon for students.",
};

export default function BuildBeyondPage() {
  return (
    <main className="event-page build-beyond-page" id="main-content">
      <section className="event-hero">
        <div className="event-container">
          <div className="event-eyebrow"><span>STJHC / FLAGSHIP HACKATHON</span><i /><span>HARDWARE + SOFTWARE</span></div>
          <div className="event-hero-grid">
            <div className="event-hero-copy">
              <p className="event-kicker">THE NEXT BUILD STARTS HERE</p>
              <h1>BUILD <em>BEYOND</em></h1>
              <p className="build-beyond-tagline">Turn ideas into reality.</p>
              <p className="build-beyond-description">Have an idea worth building? Bring it to life.</p>
              <p className="build-beyond-description">BUILD BEYOND is an open-ended hardware and software hackathon where students turn their ideas into real projects. Whether you&apos;re developing software, designing hardware, experimenting with electronics, or combining different technologies, this is your opportunity to build something meaningful.</p>
              <p className="build-beyond-description">AI tools are welcome, but they&apos;re not required. Your creativity, technical execution, and the usefulness of your project matter most.</p>
              <p className="build-beyond-description">Think beyond the ordinary. Build beyond expectations.</p>
              <div className="event-hero-actions">
                <Link className="event-primary-button" href="/hackathons/build-beyond/register">Registration details <span>↗</span></Link>
                <Link className="event-text-link" href="/hackathons/build-beyond/guidelines">Read the guidelines <span>↗</span></Link>
              </div>
            </div>
            <aside className="event-prize-panel build-beyond-prize-panel" aria-label="BUILD BEYOND thirty dollar subscription-value prize pool">
              <p>THE PRIZE POOL</p>
              <div className="event-prize-total">$30<span>in subscription-value rewards · not cash prizes</span></div>
              <div className="event-prize-line"><b>$15</b><span>1st Place</span></div>
              <div className="event-prize-line"><b>$10</b><span>2nd Place</span></div>
              <div className="event-prize-line"><b>$5</b><span>3rd Place</span></div>
              <small>Each winner chooses any available subscription within their allocated value. It is not limited to AI or technology subscriptions. The reward is subscription value, not cash.</small>
            </aside>
          </div>
          <div className="event-facts">
            <div><span>FORMAT</span><b>Open-ended</b></div>
            <div><span>BUILD</span><b>Hardware + software</b></div>
            <div><span>PARTICIPATION</span><b>Individual or team</b></div>
            <div><span>AI TOOLS</span><b>Welcome, not required</b></div>
          </div>
        </div>
      </section>

      <div className="event-container event-body">
        <section className="event-content-section" id="overview">
          <div className="event-section-label"><span>01</span><b>THE CHALLENGE</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">OPEN BRIEF / YOUR IDEA, YOUR DIRECTION</p>
            <h2>Think beyond<br /><em>the ordinary.</em></h2>
            <p className="event-body-copy">Build something meaningful. It can be a digital product, a physical prototype, an electronics experiment, or a combination of technologies. The goal is to turn your idea into a real, demonstrable project.</p>
            <div className="event-callout"><span>THE CORE IDEA</span><b>Turn ideas into reality. Build beyond expectations.</b></div>
          </div>
        </section>

        <section className="event-content-section" id="what-can-you-build">
          <div className="event-section-label"><span>02</span><b>WHAT CAN YOU BUILD?</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">ANYTHING USEFUL, CREATIVE, OR INTERESTING</p>
            <h2>Pick a direction.<br /><em>Make it real.</em></h2>
            <div className="build-beyond-category-grid">{categories.map((category, index) => <article key={category}><span>{String(index + 1).padStart(2, "0")} / BUILD AREA</span><b>{category}</b></article>)}</div>
          </div>
        </section>

        <section className="event-content-section" id="guidelines">
          <div className="event-section-label"><span>03</span><b>GUIDELINES</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">MAKE IT YOURS. SHOW YOUR WORK.</p>
            <h2>Build honestly.<br /><em>Explain clearly.</em></h2>
            <div className="build-beyond-rules">{rules.map((rule, index) => <article className="build-beyond-rule" key={rule}><span>{String(index + 1).padStart(2, "0")}</span><p>{rule}</p></article>)}</div>
          </div>
        </section>

        <section className="event-content-section" id="submission">
          <div className="event-section-label"><span>04</span><b>WHAT TO SUBMIT</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">MAKE YOUR BUILD EASY TO REVIEW</p>
            <h2>Show the work.<br /><em>Tell the story.</em></h2>
            <p className="event-body-copy">Your submission should help judges understand the problem, see what you built, and evaluate how it works. Include the materials that apply to your project type.</p>
            <ul className="event-checklist">
              <li><b>Project name and description</b><span>Explain what you built, who it is for, and what it does.</span></li>
              <li><b>Problem and solution</b><span>Describe the need you are addressing and how your project responds.</span></li>
              <li><b>Working demonstration</b><span>Provide a live demo or walkthrough video for software, or clear photos/video of a hardware prototype.</span></li>
              <li><b>Source code or technical documentation</b><span>Share a repository, circuit/design files, or equivalent documentation where applicable.</span></li>
              <li><b>Tools and contribution note</b><span>List important tools, libraries, and AI tools used, and explain each team member&apos;s contribution.</span></li>
            </ul>
          </div>
        </section>

        <section className="event-content-section" id="event-details">
          <div className="event-section-label"><span>05</span><b>EVENT DETAILS</b></div>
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
          <div className="event-section-label"><span>06</span><b>JUDGING CRITERIA</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">FAIR TO HARDWARE AND SOFTWARE</p>
            <h2>What matters<br /><em>most.</em></h2>
            <p className="event-body-copy">Projects are evaluated on the quality of the idea and how well it is brought to life. Hardware and software projects are judged using the same criteria.</p>
            <div className="build-beyond-scoring">{judging.map(([label, weight]) => <div className="build-beyond-score-row" key={label}><span>{label}</span><b>{weight}%</b></div>)}</div>
            <div className="build-beyond-score-total"><span>TOTAL</span><span>100%</span></div>
          </div>
        </section>

        <section className="event-register-section event-register-form-section" id="register">
          <div className="event-register-intro">
            <p className="event-section-kicker">07 / JOIN THE BUILD</p>
            <h2>Have an idea?<br /><em>Bring it.</em></h2>
            <p>Register your interest in BUILD BEYOND. Individual and team participation are both supported. No student account or password is required.</p>
            <p className="build-beyond-registration-note">Registration is not open yet. No opening date or deadline has been announced. Visit the registration page for the form and current status.</p>
            <Link className="event-text-link" href="/hackathons/build-beyond/register">Open the registration page ↗</Link>
            <aside className="event-register-aside"><span>STJHC / QUESTIONS?</span><b>beholdmusab@gmail.com</b><a href="mailto:beholdmusab@gmail.com">Send a question ↗</a></aside>
          </div>
          <BuildBeyondRegistrationForm />
        </section>

        <div className="event-back-row"><Link href="/hackathons/build-beyond/guidelines">Full guidelines ↗</Link><Link href="/hackathons/build-beyond/register">Registration details ↗</Link><Link href="/hackathons/make-anything-useful">Explore the AI Club hackathon ↗</Link><Link href="/#take-part">← All hackathons</Link><span>ST. JOHN&apos;S HACKATHON CLUB / BUILD BEYOND.</span></div>
      </div>
    </main>
  );
}
