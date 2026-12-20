(() => {
  const config = window.STJHACKS_SUPABASE_CONFIG || {};
  const ready = Boolean(
    window.supabase?.createClient &&
    /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.url || "") &&
    config.anonKey &&
    !config.anonKey.includes("YOUR_"),
  );
  const message = document.querySelector("#detail-message");
  const content = document.querySelector("#detail-content");

  function showUnavailable(text) {
    message.textContent = text;
    message.hidden = false;
    content.hidden = true;
  }

  function append(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = value;
    content.append(node);
    return node;
  }

  async function load() {
    if (!ready) {
      showUnavailable(
        "Public detail pages will appear here when the club publishes them. The homepage remains available without an account.",
      );
      return;
    }
    const params = new URLSearchParams(location.search);
    const kind = params.get("kind");
    const id = params.get("id");
    if (!id || !["project", "hackathon"].includes(kind)) {
      showUnavailable("This public item could not be found.");
      return;
    }

    const client = window.supabase.createClient(config.url, config.anonKey, {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    });
    const table = kind === "project" ? "projects" : "hackathons";
    const publicColumns =
      kind === "project"
        ? "id,title,description,preview_url,technologies,created_at"
        : "id,title,theme,description,starts_at,ends_at,eligibility,rules";
    let query = client
      .from(table)
      .select(publicColumns)
      .eq("id", id)
      .eq("status", "published");
    if (kind === "project") query = query.eq("visibility", "public");
    const { data: item, error } = await query.maybeSingle();
    if (error || !item) {
      showUnavailable("This item is unavailable or is no longer published.");
      return;
    }

    content.replaceChildren();
    append("p", "section-kicker", `PUBLIC ${kind.toUpperCase()} / STJHC`);
    append("h1", "", item.title);
    if (kind === "project") {
      if (item.preview_url && /^https:\/\//i.test(item.preview_url)) {
        const image = document.createElement("img");
        image.className = "detail-image";
        image.src = item.preview_url;
        image.alt = `${item.title} project preview`;
        image.loading = "lazy";
        content.append(image);
      }
      append("p", "detail-description", item.description || "");
      if (item.technologies?.length)
        append("p", "detail-meta", `TECH / ${item.technologies.join(" · ")}`);
    } else {
      if (item.theme) append("p", "detail-theme", item.theme);
      append("p", "detail-description", item.description || "");
      if (item.starts_at)
        append(
          "p",
          "detail-meta",
          `STARTS / ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.starts_at))}`,
        );
      if (item.eligibility)
        append("p", "detail-meta", `ELIGIBILITY / ${item.eligibility}`);
      if (item.rules) append("div", "detail-rules", item.rules);
    }
    const contact = document.createElement("a");
    contact.className = "button button-orange";
    contact.href = "mailto:hackathon@stjohn.edu.et";
    contact.textContent = "Ask the club about this ↗";
    content.append(contact);
    message.hidden = true;
    content.hidden = false;
  }

  load().catch(() =>
    showUnavailable(
      "We could not load this public item. Please try again later.",
    ),
  );
})();
