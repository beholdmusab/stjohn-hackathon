import { Suspense } from "react";
import ItemDetail from "@/components/ItemDetail";

export const metadata = {
  title: "Club details | St. John's Hackathon Club",
  description: "A public project or hackathon from St. John's Hackathon Club.",
};

export default function ItemPage() {
  return (
    <Suspense fallback={<div className="detail-message">Loading public details…</div>}>
      <ItemDetail />
    </Suspense>
  );
}
