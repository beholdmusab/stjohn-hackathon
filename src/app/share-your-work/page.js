import ShareForm from "@/components/ShareForm";

export const metadata = {
  title: "Share Your Work | St. John's Hackathon Club",
  description:
    "Submit your project, hack, or experiment. Your work will be reviewed by the admin and displayed on the home page.",
};

export default function ShareYourWorkPage() {
  return (
    <main id="main-content">
      <section
        className="share-section page-section"
        id="share"
        data-section-number="08"
        data-section-title="SHARE YOUR WORK"
        aria-labelledby="share-title"
      >
        <div className="section-wrap">
          <h2 id="share-title">Share your work</h2>
          <p>Tell us about something you&apos;ve built. No account required.</p>
          <ShareForm />
        </div>
      </section>
    </main>
  );
}