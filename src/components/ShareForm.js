"use client";

import { useState } from "react";
import { getSupabase } from "@/lib/supabase";

export default function ShareForm({ onSuccess }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    image_url: "",
    vercel_url: "",
    github_url: "",
    category: "project",
    tags: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const db = getSupabase();
    if (!db) {
      setError("Supabase is not configured.");
      setLoading(false);
      return;
    }
    const { error: insertError } = await db.from("shareables").insert({
      title: form.title.trim(),
      description: form.description.trim(),
      image_url: form.image_url.trim() || null,
      vercel_url: form.vercel_url.trim() || null,
      github_url: form.github_url.trim() || null,
      category: form.category,
      tags: form.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      status: "pending",
    });
    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }
    setForm({
      title: "",
      description: "",
      image_url: "",
      vercel_url: "",
      github_url: "",
      category: "project",
      tags: "",
    });
    setLoading(false);
    setSuccess(true);
    onSuccess?.();
  };

  return (
    <>
      {success && (
        <p className="success-message">
          Your submission has been sent for review. The admin will approve it before it appears on the home page.
        </p>
      )}
      <form className="share-form" onSubmit={submit}>
      <label htmlFor="share-title">Title</label>
      <input
        id="share-title"
        value={form.title}
        onChange={update("title")}
        minLength={2}
        maxLength={120}
        required
      />

      <label htmlFor="share-description">Description</label>
      <textarea
        id="share-description"
        value={form.description}
        onChange={update("description")}
        rows={4}
        maxLength={1200}
        required
      />

      <label htmlFor="share-image">Image URL</label>
      <input
        id="share-image"
        type="url"
        value={form.image_url}
        onChange={update("image_url")}
        placeholder="https://..."
      />

      <label htmlFor="share-vercel">Vercel deployment URL</label>
      <input
        id="share-vercel"
        type="url"
        value={form.vercel_url}
        onChange={update("vercel_url")}
        placeholder="https://your-project.vercel.app"
      />

      <label htmlFor="share-github">GitHub repository URL</label>
      <input
        id="share-github"
        type="url"
        value={form.github_url}
        onChange={update("github_url")}
        placeholder="https://github.com/..."
      />

      <label htmlFor="share-category">Category</label>
      <select id="share-category" value={form.category} onChange={update("category")}>
        <option value="project">Project</option>
        <option value="hackathon">Hackathon</option>
        <option value="experiment">Experiment</option>
      </select>

      <label htmlFor="share-tags">Tags (comma separated)</label>
      <input
        id="share-tags"
        value={form.tags}
        onChange={update("tags")}
        placeholder="react, python, robotics"
      />

      {error && <p className="share-error">{error}</p>}

      <button className="button button-orange" type="submit" disabled={loading}>
        {loading ? "Submitting…" : "Submit for review"}
      </button>
    </form>
    </>
  );
}