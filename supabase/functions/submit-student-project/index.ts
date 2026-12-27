import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGINS = new Set([
  "https://hackathon.stjohn.edu.et",
  "http://localhost:3000",
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const MAX_REQUEST_BYTES = 16 * 1024 * 1024;

function response(body: unknown, status: number, origin: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin",
    },
  });
}

function cleanText(value: FormDataEntryValue | null, max: number) {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function parseUrl(value: string, field: string, required = false) {
  if (!value) {
    if (required) throw new Error(field + " is required.");
    return null;
  }
  if (value.length > 2048) throw new Error(field + " is too long.");
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error("Enter a valid URL for " + field + ".");
  }
  if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname || parsed.username || parsed.password) {
    throw new Error("Enter a valid http or https URL for " + field + ".");
  }
  return parsed.toString();
}

function startsWith(bytes: Uint8Array, signature: number[]) {
  return signature.every((byte, index) => bytes[index] === byte);
}

async function readCover(file: File) {
  if (!file.size || file.size > MAX_IMAGE_BYTES) {
    throw new Error("The cover image must be 5 MB or smaller.");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (startsWith(bytes, [0xFF, 0xD8, 0xFF])) {
    return { bytes, extension: "jpg", contentType: "image/jpeg" };
  }
  if (startsWith(bytes, [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])) {
    return { bytes, extension: "png", contentType: "image/png" };
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return { bytes, extension: "webp", contentType: "image/webp" };
  }
  throw new Error("Use a real JPG, PNG, or WebP image for the cover.");
}

async function readDocument(entry: FormDataEntryValue | null, field: string) {
  if (!(entry instanceof File) || !entry.size) return null;
  if (entry.size > MAX_DOCUMENT_BYTES) {
    throw new Error(field + " must be 10 MB or smaller.");
  }
  const extension = entry.name.toLowerCase().split(".").pop() || "";
  const bytes = new Uint8Array(await entry.arrayBuffer());
  if (extension === "pdf" && startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2D])) {
    return { bytes, extension: "pdf", contentType: "application/pdf" };
  }
  if (["md", "markdown", "txt"].includes(extension)) {
    const sample = bytes.slice(0, Math.min(bytes.length, 4096));
    if (sample.some((byte) => byte === 0)) {
      throw new Error(field + " must be a text or Markdown file.");
    }
    return {
      bytes,
      extension: extension === "markdown" ? "md" : extension,
      contentType: extension === "md" || extension === "markdown" ? "text/markdown" : "text/plain",
    };
  }
  throw new Error(field + " must be a PDF, Markdown, or TXT file.");
}

function getSecretKey() {
  const packed = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (packed) {
    try {
      const keys = JSON.parse(packed);
      if (keys.default) return keys.default;
    } catch {
      // Fall through to the legacy server-only key.
    }
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
}

Deno.serve(async (req) => {
  const requestOrigin = req.headers.get("origin") || "";
  const origin = ALLOWED_ORIGINS.has(requestOrigin)
    ? requestOrigin
    : "https://hackathon.stjohn.edu.et";

  if (req.method === "OPTIONS") {
    if (requestOrigin && !ALLOWED_ORIGINS.has(requestOrigin)) {
      return response({ error: "Origin not allowed." }, 403, origin);
    }
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Vary": "Origin",
      },
    });
  }

  if (requestOrigin && !ALLOWED_ORIGINS.has(requestOrigin)) {
    return response({ error: "Origin not allowed." }, 403, origin);
  }
  if (req.method !== "POST") return response({ error: "Method not allowed." }, 405, origin);

  const declaredLength = Number(req.headers.get("content-length") || 0);
  if (declaredLength > MAX_REQUEST_BYTES) {
    return response({ error: "The total upload is too large. Keep the image under 5 MB and each document under 10 MB." }, 413, origin);
  }
  if (!(req.headers.get("content-type") || "").includes("multipart/form-data")) {
    return response({ error: "Send the form as multipart form data." }, 415, origin);
  }

  let coverPath: string | null = null;
  const documentPaths: string[] = [];

  try {
    const form = await req.formData();
    if (cleanText(form.get("website"), 200)) {
      return response({ success: true }, 200, origin);
    }

    const projectName = cleanText(form.get("project_name"), 100);
    const studentName = cleanText(form.get("student_name"), 100);
    const description = cleanText(form.get("description"), 250);
    const liveUrl = parseUrl(cleanText(form.get("live_url"), 2048), "Live project URL", true);
    const githubUrl = parseUrl(cleanText(form.get("github_url"), 2048), "GitHub URL");
    const readmeUrl = parseUrl(cleanText(form.get("readme_url"), 2048), "README URL");
    const documentationUrl = parseUrl(cleanText(form.get("documentation_url"), 2048), "Documentation URL");

    if (projectName.length < 2) throw new Error("Project name must be at least 2 characters.");
    if (studentName.length < 2) throw new Error("Student name must be at least 2 characters.");
    if (!description.length) throw new Error("Add a short project description.");

    if (githubUrl) {
      const host = new URL(githubUrl).hostname.toLowerCase();
      if (host !== "github.com" && host !== "www.github.com") {
        throw new Error("The repository link must be a GitHub URL.");
      }
    }

    const coverEntry = form.get("cover_image");
    if (!(coverEntry instanceof File) || !coverEntry.size) {
      throw new Error("Choose a project cover image.");
    }
    const cover = await readCover(coverEntry);
    const readme = await readDocument(form.get("readme_file"), "README file");
    const documentation = await readDocument(form.get("documentation_file"), "Documentation file");

    const rawTechnologies = cleanText(form.get("technologies"), 600);
    const technologies = rawTechnologies
      ? [...new Set(rawTechnologies.split(",").map((item) => item.trim()).filter(Boolean))]
      : [];
    if (technologies.length > 12 || technologies.some((item) => item.length > 32)) {
      throw new Error("Use up to 12 technologies, with each name under 33 characters.");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const secretKey = getSecretKey();
    if (!supabaseUrl || !secretKey) {
      console.error("Submission function is missing its server-side Supabase secret configuration.");
      return response({ error: "Submissions are temporarily unavailable. Please try again later." }, 503, origin);
    }

    const admin = createClient(supabaseUrl, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    coverPath = crypto.randomUUID() + "." + cover.extension;
    const coverUpload = await admin.storage
      .from("student-project-covers")
      .upload(coverPath, cover.bytes, {
        contentType: cover.contentType,
        cacheControl: "31536000",
        upsert: false,
      });
    if (coverUpload.error) throw new Error("The cover image could not be uploaded. Please try again.");

    let readmePath: string | null = null;
    if (readme) {
      readmePath = crypto.randomUUID() + "." + readme.extension;
      const upload = await admin.storage.from("student-project-documents").upload(readmePath, readme.bytes, {
        contentType: readme.contentType,
        upsert: false,
      });
      if (upload.error) throw new Error("The README file could not be uploaded. Please try again.");
      documentPaths.push(readmePath);
    }

    let documentationPath: string | null = null;
    if (documentation) {
      documentationPath = crypto.randomUUID() + "." + documentation.extension;
      const upload = await admin.storage.from("student-project-documents").upload(documentationPath, documentation.bytes, {
        contentType: documentation.contentType,
        upsert: false,
      });
      if (upload.error) throw new Error("The documentation file could not be uploaded. Please try again.");
      documentPaths.push(documentationPath);
    }

    const coverUrl = admin.storage.from("student-project-covers").getPublicUrl(coverPath).data.publicUrl;
    const { error: insertError } = await admin.from("student_projects").insert({
      project_name: projectName,
      student_name: studentName,
      description,
      cover_image_path: coverPath,
      cover_image_url: coverUrl,
      live_url: liveUrl,
      github_url: githubUrl,
      readme_url: readmeUrl,
      readme_file_path: readmePath,
      documentation_url: documentationUrl,
      documentation_path: documentationPath,
      technologies,
      status: "pending",
    });

    if (insertError) {
      console.error("Student project insert failed:", insertError.message);
      throw new Error("Your project details could not be saved. Please try again.");
    }

    return response({ success: true }, 201, origin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Something went wrong while submitting your project.";
    if (coverPath) {
      try { await adminCleanup(coverPath, documentPaths); } catch { /* best-effort cleanup */ }
    }
    const status = /required|valid|must|choose|add a short|Use up to|GitHub URL/i.test(message) ? 400 : 500;
    return response({ error: message }, status, origin);
  }

  async function adminCleanup(cover: string, docs: string[]) {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const secretKey = getSecretKey();
    if (!supabaseUrl || !secretKey) return;
    const admin = createClient(supabaseUrl, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    await admin.storage.from("student-project-covers").remove([cover]);
    if (docs.length) await admin.storage.from("student-project-documents").remove(docs);
  }
});
