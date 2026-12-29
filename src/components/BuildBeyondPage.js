import Link from "next/link";
import BuildBeyondRegistrationForm from "@/components/BuildBeyondRegistrationForm";

const guidelines = [
  "Build something original. Existing work may inspire you, but your submission must show meaningful work by your team.",
  "Hardware, software, electronics, robotics, AI, and combined projects are all welcome.",
  "AI tools, libraries, frameworks, and open-source resources are allowed. Be transparent about what you used.",
  "Enter individually or as a team. Every participant must be able to explain their contribution.",
  "Show a working product or a clearly demonstrated prototype. Be honest about what works and what does not.",
  "Respect others' privacy and intellectual property. Plagiarism and misleading demos are not allowed.",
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
  description: "BUILD BEYOND — Turn ideas into reality. One-page event brief, guidelines, judging, and registration.",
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
              <p className="build-beyond-description">An open-ended online student hackathon for turning ideas into real projects. Build software, hardware, electronics, robotics, or something that combines them from wherever you are. AI tools are welcome, but not required.</p>
              <div className="event-hero-actions">
                <a className="event-primary-button" href="#register">Register your interest <span>↓</span></a>
                <a className="event-text-link" href="#guidelines">Quick guidelines <span>↓</span></a>
              </div>
            </div>
            <aside className="event-prize-panel build-beyond-prize-panel" aria-label="BUILD BEYOND subscription-value prizes">
              <p>THE PRIZE POOL</p>
              <div className="event-prize-total">$30<span>in subscription value · not cash</span></div>
              <div className="event-prize-line"><b>$15</b><span>1st Place</span></div>
              <div className="event-prize-line"><b>$10</b><span>2nd Place</span></div>
              <div className="event-prize-line"><b>$5</b><span>3rd Place</span></div>
              <small>Each winner chooses any available subscription within their allocated value. It is not limited to AI or technology subscriptions.</small>
            </aside>
          </div>
          <div className="event-facts">
            <div><span>BUILD</span><b>Hardware + software</b></div>
            <div><span>FORMAT</span><b>Fully online</b></div>
            <div><span>PARTICIPATION</span><b>Individual or team</b></div>
            <div><span>AI TOOLS</span><b>Allowed, not required</b></div>
            <div><span>DATES</span><b>To be announced</b></div>
          </div>
        </div>
      </section>

      <div className="event-container event-body">
        <section className="event-content-section" id="overview">
          <div className="event-section-label"><span>01</span><b>THE CHALLENGE</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">YOUR IDEA. YOUR DIRECTION.</p>
            <h2>Make something<br /><em>real.</em></h2>
            <p className="event-body-copy">Build a useful product, solve a problem, experiment with technology, or create something people can interact with. The goal is to demonstrate what you made and why it matters.</p>
            <div className="build-beyond-category-grid">
              {["Software and websites", "Hardware and electronics", "Embedded systems and IoT", "AI-powered applications", "Robotics and automation", "Creative or hybrid projects"].map((category, index) => <article key={category}><span>{String(index + 1).padStart(2, "0")} / BUILD AREA</span><b>{category}</b></article>)}
            </div>
          </div>
        </section>

        <section className="event-content-section" id="eligibility">
          <div className="event-section-label"><span>02</span><b>ELIGIBILITY</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">WHO CAN TAKE PART?</p>
            <h2>Start with<br /><em>curiosity.</em></h2>
            <p className="event-body-copy">The hackathon will be conducted fully online. You can participate remotely, individually or as a team; no in-person attendance is required. Final eligibility details and any participation requirements will be confirmed before registration opens.</p>
          </div>
        </section>

        <section className="event-content-section" id="guidelines">
          <div className="event-section-label"><span>03</span><b>QUICK GUIDELINES</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">MAKE IT YOURS. SHOW YOUR WORK.</p>
            <h2>Build honestly.<br /><em>Explain clearly.</em></h2>
            <div className="build-beyond-rules">{guidelines.map((rule, index) => <article className="build-beyond-rule" key={rule}><span>{String(index + 1).padStart(2, "0")}</span><p>{rule}</p></article>)}</div>
          </div>
        </section>

        <section className="event-content-section" id="submission">
          <div className="event-section-label"><span>04</span><b>WHAT TO SUBMIT</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">MAKE YOUR PROJECT EASY TO REVIEW</p>
            <h2>Show the build.<br /><em>Tell the story.</em></h2>
            <ul className="event-checklist">
              <li><b>Project name and short description</b><span>What does it do, and who is it for?</span></li>
              <li><b>Online project demonstration</b><span>Share a live demo or recorded video. For hardware, include clear photos or video of the prototype.</span></li>
              <li><b>Code or technical documentation</b><span>Repository, design files, circuit details, or equivalent materials where applicable.</span></li>
              <li><b>Tools and contribution note</b><span>List important tools, including AI tools, and explain each team member&apos;s contribution.</span></li>
            </ul>
          </div>
        </section>

        <section className="event-content-section" id="judging">
          <div className="event-section-label"><span>05</span><b>JUDGING</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">THE SAME STANDARDS FOR EVERY BUILD</p>
            <h2>What matters<br /><em>most.</em></h2>
            <div className="build-beyond-scoring">{judging.map(([label, weight]) => <div className="build-beyond-score-row" key={label}><span>{label}</span><b>{weight}%</b></div>)}</div>
            <div className="build-beyond-score-total"><span>TOTAL</span><span>100%</span></div>
          </div>
        </section>

        <section className="event-content-section" id="timeline">
          <div className="event-section-label"><span>06</span><b>TIMELINE</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">CONFIRMED EVENT START</p>
            <h2>We start on<br /><em>February 1.</em></h2>
            <p className="event-body-copy">BUILD BEYOND begins February 1, 2027 and will run fully online. Registration opening, deadlines, building period, and judging details will be announced separately.</p>
            <div className="build-beyond-scoring">
              {[["Event start", "February 1, 2027"], ["Registration opening", "To be announced"], ["Registration deadline", "To be announced"], ["Building period", "To be announced"], ["Submission deadline", "To be announced"], ["Judging", "To be announced"], ["Results announcement", "To be announced"]].map(([label, value]) => <div className="build-beyond-score-row" key={label}><span>{label}</span><b>{value}</b></div>)}
            </div>
          </div>
        </section>

        <section className="event-content-section" id="faq">
          <div className="event-section-label"><span>07</span><b>FAQ</b></div>
          <div className="event-section-content">
            <p className="event-section-kicker">QUICK ANSWERS</p>
            <h2>Before you<br /><em>start building.</em></h2>
            <div className="build-beyond-faq">
              <details><summary>Can I participate individually?</summary><p>Yes. Individual and team entries are both supported.</p></details>
              <details><summary>Can I use AI tools?</summary><p>Yes. AI tools are allowed but not required. Be transparent about the tools you used and what you made yourself.</p></details>
              <details><summary>What kinds of projects are accepted?</summary><p>Software, hardware, electronics, embedded systems, AI, robotics, and creative or hybrid projects are welcome.</p></details>
              <details><summary>Are the prizes cash?</summary><p>No. The $15, $10, and $5 awards are subscription-value prizes. Each winner chooses an available subscription within their allocated value.</p></details>
              <details><summary>Is BUILD BEYOND online?</summary><p>Yes. BUILD BEYOND will be fully online. Participants will take part remotely and submit their project materials digitally. No in-person attendance is required.</p></details>
              <details><summary>How will I demonstrate a hardware project online?</summary><p>Include clear photos and a recorded video showing your prototype, how it works, and the parts you built. You can also provide design files or technical documentation.</p></details>
              <details><summary>When does the hackathon happen?</summary><p>BUILD BEYOND begins February 1, 2027. Registration opening, deadlines, building period, and judging details will be announced separately.</p></details>
            </div>
          </div>
        </section>

        <section className="event-register-section event-register-form-section" id="register">
          <div className="event-register-intro">
            <p className="event-section-kicker">08 / JOIN THE BUILD</p>
            <h2>Have an idea?<br /><em>Bring it.</em></h2>
            <p>Register individually or with a team. Tell us what you want to build. No student account or password is required.</p>
            <p className="build-beyond-registration-note">BUILD BEYOND starts February 1, 2027 and will be fully online. You can participate remotely. Registration dates and the submission schedule will be announced separately.</p>
            <aside className="event-register-aside"><span>STJHC / QUESTIONS?</span><b>hackathon@stjohn.edu.et</b><a href="mailto:hackathon@stjohn.edu.et">Send a question ↗</a></aside>
          </div>
          <BuildBeyondRegistrationForm />
        </section>

        <div className="event-back-row"><Link href="/hackathons/make-anything-useful">Explore the AI Club hackathon ↗</Link><Link href="/#take-part">← All hackathons</Link><span>ST. JOHN&apos;S HACKATHON CLUB / BUILD BEYOND.</span></div>
      </div>
    </main>
  );
}
