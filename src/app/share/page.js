import Link from "next/link";
import ShareProjectForm from "@/components/ShareProjectForm";

export const metadata = {
  title: "Share your work | St. John's Hackathon Club",
  description: "Submit a project you have built for the St. John's Hackathon Club showcase.",
};

export default function ShareProjectPage() {
  return (
    <main className="share-page" id="main-content">
      <div className="share-shell">
        <Link className="share-back-link" href="/projects">← BACK TO PROJECTS</Link>
        <header className="share-intro">
          <p className="section-kicker">STJHC / COMMUNITY SHOWCASE</p>
          <h1>Made here.<br /><em>Shared here.</em></h1>
          <p>Built something useful, weird, clever, or just worth showing? Put it in the club showcase. No account needed.</p>
        </header>
        <ShareProjectForm />
      </div>
    </main>
  );
}
