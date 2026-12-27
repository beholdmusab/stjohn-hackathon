"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { isSupabaseConfigured, supabasePublishableKey, supabaseUrl } from "@/utils/supabase/config";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

function isWebUrl(value) {
  try {
    const parsed = new URL(value);
    return ["http:", "https:"].includes(parsed.protocol) && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

function isAllowedDocument(file) {
  return /\\.(pdf|md|markdown|txt)$/i.test(file.name);
}

export default function ShareProjectForm() {
  const [fields, setFields] = useState({
    projectName: "",
    studentName: "",
    description: "",
    liveUrl: "",
    githubUrl: "",
    readmeUrl: "",
    documentationUrl: "",
    technologies: "",
  });
  const [coverImage, setCoverImage] = useState(null);
  const [readmeFile, setReadmeFile] = useState(null);
  const [documentationFile, setDocumentationFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [dragging, setDragging] = useState({ cover: false, readme: false, documentation: false });
  const coverInput = useRef(null);

  useEffect(() => {
    if (!coverImage) {
      setPreviewUrl("");
      return undefined;
    }
    const objectUrl = URL.createObjectURL(coverImage);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [coverImage]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setFields((current) => ({ ...current, [name]: value }));
  };

  const setCoverFile = (file) => {
    if (!file) return;
    const validType = ["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      /\.(jpe?g|png|webp)$/i.test(file.name);
    if (!validType) {
      setError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("The cover image must be 5 MB or smaller.");
      return;
    }
    setCoverImage(file);
    setError("");
  };

  const chooseCover = (event) => {
    setCoverFile(event.target.files?.[0]);
    event.target.value = "";
  };

  const setDocumentFile = (file, setter) => {
    if (!file) return;
    if (!isAllowedDocument(file)) {
      setError("Documents must be PDF, Markdown, or TXT files.");
      return;
    }
    if (file.size > MAX_DOCUMENT_BYTES) {
      setError("Each document must be 10 MB or smaller.");
      return;
    }
    setter(file);
    setError("");
  };

  const chooseDocument = (setter) => (event) => {
    setDocumentFile(event.target.files?.[0], setter);
    event.target.value = "";
  };

  const dragHandlers = (key, onFile) => ({
    onDragEnter: (event) => { event.preventDefault(); setDragging((current) => ({ ...current, [key]: true })); },
    onDragOver: (event) => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; },
    onDragLeave: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setDragging((current) => ({ ...current, [key]: false }));
    },
    onDrop: (event) => {
      event.preventDefault();
      setDragging((current) => ({ ...current, [key]: false }));
      const files = Array.from(event.dataTransfer.files || []);
      if (files.length !== 1) { setError("Drop one file at a time."); return; }
      onFile(files[0]);
    },
  });

  const submit = (event) => {
    event.preventDefault();
    setError("");

    if (!isSupabaseConfigured()) {
      setError("Submissions are temporarily unavailable. Please try again later.");
      return;
    }
    if (!coverImage) {
      setError("Add a cover image for your project.");
      return;
    }
    if (!isWebUrl(fields.liveUrl.trim())) {
      setError("Enter a valid live project URL beginning with https:// or http://.");
      return;
    }
    if (fields.githubUrl.trim()) {
      if (!isWebUrl(fields.githubUrl.trim()) || !["github.com", "www.github.com"].includes(new URL(fields.githubUrl.trim()).hostname.toLowerCase())) {
        setError("Enter a valid GitHub repository URL.");
        return;
      }
    }
    for (const [value, label] of [
      [fields.readmeUrl, "README URL"],
      [fields.documentationUrl, "Documentation URL"],
    ]) {
      if (value.trim() && !isWebUrl(value.trim())) {
        setError("Enter a valid " + label + ".");
        return;
      }
    }
    if (fields.description.trim().length > 250) {
      setError("Keep the description to 250 characters or fewer.");
      return;
    }

    const body = new FormData();
    body.append("project_name", fields.projectName.trim());
    body.append("student_name", fields.studentName.trim());
    body.append("description", fields.description.trim());
    body.append("live_url", fields.liveUrl.trim());
    body.append("github_url", fields.githubUrl.trim());
    body.append("readme_url", fields.readmeUrl.trim());
    body.append("documentation_url", fields.documentationUrl.trim());
    body.append("technologies", fields.technologies.trim());
    body.append("cover_image", coverImage);
    body.append("website", "");
    if (readmeFile) body.append("readme_file", readmeFile);
    if (documentationFile) body.append("documentation_file", documentationFile);

    setSubmitting(true);
    setProgress(0);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", supabaseUrl + "/functions/v1/submit-student-project");
    xhr.setRequestHeader("apikey", supabasePublishableKey);
    xhr.timeout = 120000;
    xhr.upload.onprogress = (uploadEvent) => {
      if (uploadEvent.lengthComputable) {
        setProgress(Math.min(100, Math.round((uploadEvent.loaded / uploadEvent.total) * 100)));
      }
    };
    xhr.onload = () => {
      let result = {};
      try { result = JSON.parse(xhr.responseText || "{}"); } catch { /* handled below */ }
      setSubmitting(false);
      if (xhr.status >= 200 && xhr.status < 300 && result.success) {
        setProgress(100);
        setSubmitted(true);
        return;
      }
      setError(result.error || "Your project could not be submitted. Please check your connection and try again.");
    };
    xhr.onerror = () => {
      setSubmitting(false);
      setError("The upload was interrupted. Check your connection and try again.");
    };
    xhr.ontimeout = () => {
      setSubmitting(false);
      setError("The upload took too long. Try again with a smaller file or a stronger connection.");
    };
    xhr.send(body);
  };

  if (submitted) {
    return (
      <section className="share-success" role="status" aria-live="polite">
        <span className="share-success-mark">✓</span>
        <p className="section-kicker">SUBMISSION RECEIVED</p>
        <h2>Your project is in review.</h2>
        <p>Your project has been submitted! It will appear in the showcase once reviewed.</p>
        <Link className="button button-orange" href="/projects">Back to projects <span>↗</span></Link>
      </section>
    );
  }

  return (
    <form className="student-project-form" onSubmit={submit}>
      <div className="share-form-heading">
        <span>PROJECT DETAILS</span>
        <b>01 / 03</b>
      </div>
      <div className="share-form-grid">
        <label className="share-field">
          Project name <i>REQUIRED</i>
          <input name="projectName" value={fields.projectName} onChange={updateField} maxLength={100} required placeholder="What did you build?" />
        </label>
        <label className="share-field">
          Your full name <i>REQUIRED</i>
          <input name="studentName" value={fields.studentName} onChange={updateField} maxLength={100} required placeholder="First and last name" />
        </label>
        <label className="share-field share-field-full">
          Short description <i>REQUIRED · 250 CHARACTERS MAX</i>
          <textarea name="description" value={fields.description} onChange={updateField} maxLength={250} rows={3} required placeholder="What does it do, and why did you make it?" />
          <small className="share-character-count">{fields.description.length}/250</small>
        </label>
        <div className="share-field share-field-full">
          <span className="share-label">Project cover image <i>REQUIRED · JPG, PNG OR WEBP · 5 MB MAX</i></span>
          <input ref={coverInput} className="share-file-input" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" onChange={chooseCover} />
          <div className={`share-cover-picker${dragging.cover ? " is-dragging" : ""}`} {...dragHandlers("cover", setCoverFile)}>
            {previewUrl ? (
              <img className="share-cover-preview" src={previewUrl} alt="Preview of the selected project cover" />
            ) : (
              <div className="share-cover-empty"><span>＋</span><b>Drop an image here or choose a file</b><small>JPG, PNG or WebP · Up to 5 MB · Landscape images work best.</small></div>
            )}
            <div className="share-cover-controls">
              <button type="button" className="share-secondary-button" onClick={() => coverInput.current?.click()}>
                {coverImage ? "Replace image" : "Choose image"}
              </button>
              {coverImage && <span>{coverImage.name} · {(coverImage.size / 1024 / 1024).toFixed(1)} MB</span>}
              <small>Or drag an image into this area.</small>
            </div>
          </div>
        </div>
        <label className="share-field share-field-full">
          Live project URL <i>REQUIRED</i>
          <input name="liveUrl" type="url" inputMode="url" value={fields.liveUrl} onChange={updateField} required placeholder="https://your-project.vercel.app" />
          <small>Link to the working project. Vercel, Netlify, GitHub Pages, or another host is fine.</small>
        </label>
      </div>

      <div className="share-form-heading share-form-divider">
        <span>MORE ABOUT YOUR BUILD</span>
        <b>02 / 03 · OPTIONAL</b>
      </div>
      <div className="share-form-grid">
        <label className="share-field share-field-full">
          GitHub repository URL <i>OPTIONAL</i>
          <input name="githubUrl" type="url" inputMode="url" value={fields.githubUrl} onChange={updateField} placeholder="https://github.com/username/project" />
        </label>
        <label className="share-field">
          README URL <i>OPTIONAL</i>
          <input name="readmeUrl" type="url" inputMode="url" value={fields.readmeUrl} onChange={updateField} placeholder="https://..." />
        </label>
        <div className="share-field">
          <span className="share-label">README file <i>OPTIONAL · PDF, MD OR TXT</i></span>
          <input className="share-file-input" id="share-readme-file" type="file" accept=".pdf,.md,.markdown,.txt,application/pdf,text/plain,text/markdown" onChange={chooseDocument(setReadmeFile)} />
          <label className={`share-document-picker${dragging.readme ? " is-dragging" : ""}`} htmlFor="share-readme-file" {...dragHandlers("readme", (file) => setDocumentFile(file, setReadmeFile))}>{readmeFile ? readmeFile.name : "Drop README here or choose file"}</label>
        </div>
        <label className="share-field share-field-full">
          Additional documentation URL <i>OPTIONAL</i>
          <input name="documentationUrl" type="url" inputMode="url" value={fields.documentationUrl} onChange={updateField} placeholder="https://..." />
        </label>
        <div className="share-field share-field-full">
          <span className="share-label">Additional documentation file <i>OPTIONAL · PDF, MD OR TXT · 10 MB MAX</i></span>
          <input className="share-file-input" id="share-documentation-file" type="file" accept=".pdf,.md,.markdown,.txt,application/pdf,text/plain,text/markdown" onChange={chooseDocument(setDocumentationFile)} />
          <label className={`share-document-picker${dragging.documentation ? " is-dragging" : ""}`} htmlFor="share-documentation-file" {...dragHandlers("documentation", (file) => setDocumentFile(file, setDocumentationFile))}>{documentationFile ? documentationFile.name : "Drop documentation here or choose file"}</label>
        </div>
        <label className="share-field share-field-full">
          Technologies used <i>OPTIONAL · SEPARATE WITH COMMAS</i>
          <input name="technologies" value={fields.technologies} onChange={updateField} maxLength={600} placeholder="HTML, CSS, JavaScript, Python, React..." />
        </label>
      </div>

      <div className="share-form-heading share-form-divider">
        <span>REVIEW & SUBMIT</span>
        <b>03 / 03</b>
      </div>
      <p className="share-review-note">Every project is reviewed by a club organizer before it appears in the public showcase. Submitting does not publish it immediately.</p>
      {error && <p className="share-error" role="alert">{error}</p>}
      {submitting && (
        <div className="share-progress-wrap" aria-live="polite">
          <div className="share-progress-label"><span>Uploading your project</span><b>{progress}%</b></div>
          <div className="share-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{ width: progress + "%" }} /></div>
        </div>
      )}
      <div className="share-submit-row">
        <span>NO ACCOUNT REQUIRED</span>
        <button className="button button-orange share-submit" type="submit" disabled={submitting || !isSupabaseConfigured()}>
          {submitting ? "Submitting…" : "Submit project"} <span>↗</span>
        </button>
      </div>
    </form>
  );
}
