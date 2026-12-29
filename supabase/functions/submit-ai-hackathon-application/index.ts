import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGINS = new Set(["https://hackathon.stjohn.edu.et", "http://localhost:3000"]);
const REGISTRATION_OPENS_AT = new Date("2026-12-31T21:00:00.000Z").getTime();
const GRADES = new Set(["Grade 9", "Grade 10", "Grade 11", "Grade 12"]);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  if (Date.now() < REGISTRATION_OPENS_AT) return response({ error: "Registration for Make Anything Useful with AI opens January 1, 2027 at 12:00 AM Ethiopia time." }, 403, origin);
  const length = Number(req.headers.get("content-length") || 0);
  if (length > 16000) return response({ error: "The application is too large." }, 413, origin);
  if (!(req.headers.get("content-type") || "").includes("application/json")) return response({ error: "Send the application as JSON." }, 415, origin);

  try {
    const body = await req.json();
    if (clean(body.website, 200)) return response({ success: true }, 200, origin);
    const fullName = clean(body.full_name, 120);
    const email = clean(body.email, 254).toLowerCase();
    const grade = clean(body.grade, 20);
    const classSection = clean(body.class_section, 40);
    const phone = clean(body.phone, 40);
    const preference = body.team_preference || (body.participation === "team" ? "have_team" : "individual");
    if (fullName.length < 2) throw new Error("Enter your full name.");
    if (!EMAIL.test(email)) throw new Error("Enter a valid email address.");
    if (!GRADES.has(grade)) throw new Error("Choose your grade.");
    if (classSection.length < 1) throw new Error("Enter your class or section.");
    if (!["individual", "looking_for_team", "have_team"].includes(preference)) throw new Error("Choose a valid team preference.");

    const participation = preference === "have_team" ? "team" : "solo";
    const teamName = participation === "team" ? clean(body.team_name, 100) : "";
    const teamMembers = participation === "team" ? clean(body.team_members, 500) : "";
    if (participation === "team" && teamName.length < 2) throw new Error("Enter your team name.");
    if (participation === "team" && teamMembers.length < 2) throw new Error("List your team members.");

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const secretKey = getSecretKey();
    if (!supabaseUrl || !secretKey) {
      console.error("AI event application function is missing its server-side Supabase secret configuration.");
      return response({ error: "Registration is temporarily unavailable." }, 503, origin);
    }
    const admin = createClient(supabaseUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }});
    const { error } = await admin.from("applications").insert({
      hackathon_slug: "make-anything-useful", full_name: fullName, email, grade, class_section,
      phone: phone || null, participation, team_preference: preference, team_name: teamName || null,
      team_members: teamMembers || null, project_name: clean(body.project_name, 120) || null,
      project_idea: clean(body.project_idea, 1200) || null, ai_tools: clean(body.ai_tools, 300) || null, status: "new",
    });
    if (error) {
      if (error.code === "23505") return response({ error: "An application already exists for this email address." }, 409, origin);
      console.error("AI event application insert failed:", error.message);
      return response({ error: "Your application could not be saved. Please try again." }, 500, origin);
    }
    return response({ success: true }, 201, origin);
  } catch (error) {
    return response({ error: error instanceof Error ? error.message : "Invalid application details." }, 400, origin);
  }
});
