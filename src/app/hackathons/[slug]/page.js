import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import DynamicHackathonPage from "@/components/DynamicHackathonPage";
import { supabaseConfig } from "@/utils/supabase/config";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return { title: slug.replaceAll("-", " ") + " | St. John's Hackathon Club" };
}

export default async function ManagedHackathonRoute({ params }) {
  const { slug } = await params;
  const db = createClient(supabaseConfig.url, supabaseConfig.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: event, error } = await db
    .from("hackathons")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error || !event) notFound();

  const { data: milestones } = await db
    .from("hackathon_milestones")
    .select("id,title,kind,starts_at,ends_at,description")
    .eq("hackathon_slug", slug)
    .eq("status", "published")
    .order("starts_at", { ascending: true });

  return <DynamicHackathonPage event={event} milestones={milestones || []} />;
}
