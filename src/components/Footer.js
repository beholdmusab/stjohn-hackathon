import Link from "next/link";
import BrandMark from "./BrandMark";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <Link className="footer-brand" href="/#intro">
          <BrandMark className="footer-brand-mark" size={26} /> HACK CLUB
        </Link>
        <p>
          A student community at St. John for building, experimenting, and
          learning together.
        </p>
        <a className="footer-email" href="mailto:hackathon@stjohn.edu.et">
          hackathon@stjohn.edu.et ↗
        </a>
      </div>
      <div className="footer-bottom">
        <nav className="footer-nav" aria-label="Footer navigation">
          <Link href="/#the-club">What happens</Link>
          <Link href="/#hackathons">Hackathons</Link>
          <Link href="/#projects">Projects</Link>
          <Link href="/share-your-work">Share your work</Link>
          <Link href="/#community">How it works</Link>
          <Link href="/admin">Organizer portal</Link>
          <Link href="/#get-involved">Join</Link>
          <Link href="/#announcements">Announcements</Link>
          <Link href="/#contact">Contact</Link>
        </nav>
        <span>© <span id="copyright-year">2026</span> ST. JOHN&apos;S HACK CLUB</span>
        <a href="https://stjohn.edu.et" target="_blank" rel="noreferrer">
          ST. JOHN SCHOOL ↗
        </a>
      </div>
    </footer>
  );
}
