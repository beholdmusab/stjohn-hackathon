import Link from "next/link";
import BuildBeyondRegistrationForm from "@/components/BuildBeyondRegistrationForm";

export default function BuildBeyondRegistrationPage() {
  return (
    <main className="event-page build-beyond-page" id="main-content">
      <section className="event-hero">
        <div className="event-container">
          <div className="event-eyebrow"><span>STJHC / BUILD BEYOND</span><i /><span>REGISTRATION</span></div>
          <div className="event-hero-grid">
            <div className="event-hero-copy">
              <p className="event-kicker">YOUR IDEA STARTS HERE</p>
              <h1>Register to <em>build.</em></h1>
              <p className="build-beyond-tagline">Turn ideas into reality.</p>
              <p className="build-beyond-description">Tell us who you are, how you plan to participate, and what you want to build. Individual and team registrations are supported. No student account or login is required.</p>
              <div className="event-hero-actions"><Link className="event-text-link" href="/hackathons/build-beyond">Event overview ↗</Link><Link className="event-text-link" href="/hackathons/build-beyond/guidelines">Read guidelines ↗</Link></div>
            </div>
            <aside className="event-prize-panel build-beyond-prize-panel" aria-label="BUILD BEYOND prize pool">
              <p>BUILD BEYOND PRIZE POOL</p>
              <div className="event-prize-total">$30<span>subscription value · not cash</span></div>
              <div className="event-prize-line"><b>$15</b><span>1st Place</span></div>
              <div className="event-prize-line"><b>$10</b><span>2nd Place</span></div>
              <div className="event-prize-line"><b>$5</b><span>3rd Place</span></div>
              <small>Each winner chooses any available subscription within the allocated value. Not limited to AI or technology subscriptions.</small>
            </aside>
          </div>
        </div>
      </section>
      <div className="event-container event-body">
        <section className="event-register-section event-register-form-section" id="register">
          <div className="event-register-intro">
            <p className="event-section-kicker">01 / PARTICIPANT DETAILS</p>
            <h2>Have an idea?<br /><em>Bring it.</em></h2>
            <p>Registration is currently closed. The form will become active when registration officially opens. No opening date or deadline is being assumed here.</p>
            <aside className="event-register-aside"><span>STJHC / QUESTIONS?</span><b>hackathon@stjohn.edu.et</b><a href="mailto:hackathon@stjohn.edu.et">Send a question ↗</a></aside>
          </div>
          <BuildBeyondRegistrationForm />
        </section>
        <div className="event-back-row"><Link href="/hackathons/build-beyond">← Event overview</Link><Link href="/hackathons/build-beyond/guidelines">Guidelines ↗</Link><Link href="/#take-part">All hackathons</Link></div>
      </div>
    </main>
  );
}
