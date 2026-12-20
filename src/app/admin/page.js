import AdminPortal, { AdminHeader } from "@/components/AdminPortal";

export const metadata = {
  title: "Organizer portal | St. John's Hackathon Club",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className="account-page">
      <AdminHeader />
      <AdminPortal />
    </div>
  );
}
