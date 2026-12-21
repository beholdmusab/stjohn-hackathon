import Link from "next/link";
import RegisterForm, { AccountHeader } from "@/components/RegisterForm";

export const metadata = {
  title: "Register | St. John's Hackathon Club",
  description: "Register your interest in joining St. John's Hackathon Club.",
};

export default function RegisterPage() {
  return (
    <div className="account-page">
      <a className="skip-link" href="#register-main">Skip to content</a>
      <AccountHeader />
      <RegisterForm />
      <footer className="account-footer">
        <Link href="/">← Return to the public website</Link>
        <span>One form. No student accounts.</span>
      </footer>
    </div>
  );
}
