import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGINS = new Set(["https://hackathon.stjohn.edu.et", "http://localhost:3000"]);
const CATEGORIES = new Set(["Hardware", "Software", "AI", "Electronics/IoT", "Robotics", "Other"]);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGISTRATION_OPEN = false;

function response(body: unknown, status: number, origin: string) {
  return new Response(JSON.stringify(body), { status, headers: {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  }});
}
function clean(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
function getSecretKey() {
  const packed = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (packed) {
    try { const keys = JSON.parse(packed); if (keys.default) return keys.default; } catch { /* fallback */ }
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
}

Deno.serve(async (req) => {
  const requestOrigin = req.headers.get("origin") || "";
  const origin = ALLOWED_ORIGINS.has(requestOrigin) ? requestOrigin : "https://hackathon.stjohn.edu.et";
  if (req.method === "OPTIONS") {
    if (requestOrigin && !ALLOWED_ORIGINS.has(requestOrigin)) return response({ error: "Origin not allowed." }, 403, origin);
    return new Response("ok", { headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin",
    }});
  }
  if (requestOrigin && !ALLOWED_ORIGINS.has(requestOrigin)) return response({ error: "Origin not allowed." }, 403, origin);
  if (req.method !== "POST") return response({ error: "Method not allowed." }, 405, origin);
  if (!REGISTRATION_OPEN) return response({ error: "BUILD BEYOND registration is not open yet." }, 403, origin);
  const length = Number(req.headers.get("content-length") || 0);
  if (length > 20000) return response({ error: "The registration form is too large." }, 413, origin);
  if (!(req.headers.get("content-type") || "").includes("application/json")) return response({ error: "Send the registration as JSON." }, 415, origin);

  try {
    const body = await req.json();
    if (clean(body.website, 200)) return response({ success: true }, 200, origin);
    if (body.hackathon_slug !== "build-beyond") return response({ error: "Invalid hackathon." }, 400, origin);
    const fullName = clean(body.full_name, 120);
    const gradeClass = clean(body.grade_class, 40);
    const email = clean(body.contact_email, 254).toLowerCase();
    const teamPreference = body.team_preference || (body.participation_type === "team" ? "have_team" : "individual");
    if (!["individual", "have_team", "looking_for_team"].includes(teamPreference)) throw new Error("Choose a valid team preference.");
    const participation = teamPreference === "have_team" ? "team" : "individual";
    const idea = clean(body.project_idea, 2000);
    const category = body.project_category;
    if (fullName.length < 2) throw new Error("Enter your full name.");
    if (!gradeClass) throw new Error("Enter your grade or class.");
    if (!EMAIL.test(email)) throw new Error("Enter a valid contact email.");
    if (!["individual", "team"].includes(participation)) throw new Error("Choose individual or team participation.");
    if (idea.length < 10) throw new Error("Describe your project idea or the problem you want to solve.");
    if (!CATEGORIES.has(category)) throw new Error("Choose a valid project category.");

    let teamName: string | null = null;
    let teamLeaderContact: string | null = null;
    let teamMembers: Array<{name:string;grade:string}> = [];
    if (participation === "team") {
      teamName = clean(body.team_name, 100);
      teamLeaderContact = clean(body.team_leader_contact, 254);
      if (teamName.length < 2) throw new Error("Enter your team name.");
      if (teamLeaderContact.length < 3) throw new Error("Enter the team leader's contact information.");
      if (!Array.isArray(body.team_members) || body.team_members.length < 1) throw new Error("Add the names and grades of your team members.");
      teamMembers = body.team_members.map((member: unknown) => {
        const row = member && typeof member === "object" ? member as Record<string, unknown> : {};
        const name = clean(row.name, 120);
        const grade = clean(row.grade, 40);
        if (name.length < 2 || !grade) throw new Error("Every team member needs a name and grade.");
        return { name, grade };
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const secretKey = getSecretKey();
    if (!supabaseUrl || !secretKey) {
      console.error("BUILD BEYOND registration function is missing its server-side Supabase secret configuration.");
      return response({ error: "Registration is temporarily unavailable." }, 503, origin);
    }
    const admin = createClient(supabaseUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }});
    const { error } = await admin.from("hackathon_registrations").insert({
      hackathon_slug: "build-beyond",
      full_name: fullName,
      grade_class: gradeClass,
      contact_email: email,
      participation_type: participation,
      team_preference: teamPreference,
      project_idea: idea,
      project_category: category,
      team_name: teamName,
      team_members: teamMembers,
      team_leader_contact: teamLeaderContact,
      previous_experience: clean(body.previous_experience, 1000) || null,
      planned_tools: clean(body.planned_tools, 500) || null,
      additional_comments: clean(body.additional_comments, 1000) || null,
      status: "new",
    });
    if (error) {
      if (error.code === "23505") return response({ error: "A BUILD BEYOND registration already exists for this email address." }, 409, origin);
      console.error("BUILD BEYOND registration insert failed:", error.message);
      return response({ error: "Your registration could not be saved. Please try again." }, 500, origin);
    }
    return response({ success: true }, 201, origin);
  } catch (error) {
    return response({ error: error instanceof Error ? error.message : "Invalid registration details." }, 400, origin);
  }
});
