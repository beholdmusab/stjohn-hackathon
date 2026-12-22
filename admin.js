(() => {
  const c = window.STJHACKS_SUPABASE_CONFIG || {},
    login = document.querySelector("#admin-login"),
    app = document.querySelector("#admin-app"),
    form = document.querySelector("#admin-login-form"),
    msg = document.querySelector("#admin-message"),
    body = document.querySelector("#registration-rows"),
    count = document.querySelector("#registration-count"),
    search = document.querySelector("#registration-search");

  // Initialise Supabase client
  const db = window.supabase.createClient(c.url, c.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });

  const allowed = u => ["organizer", "admin"].includes(u?.app_metadata?.role);

  // ---------- render helpers ----------
  const td = (tr, t, cls) => {
    const n = document.createElement("td");
    n.className = cls || "";
    n.textContent = t || "-";
    tr.append(n);
    return n;
  };
  const th = (txt, cls) => {
    const n = document.createElement("th");
    n.className = cls || "";
    n.textContent = txt;
    return n;
  };

  // ---------- render functions ----------
  function render() {
    const q = (search.value || "").trim().toLowerCase(),
      list = items.filter(x =>
        (x.full_name + " " + x.email + " " + x.grade + " " + x.interests).toLowerCase().includes(q),
      );
    count.textContent = list.length + " REGISTRATION" + (list.length === 1 ? "" : "S");
    body.replaceChildren();
    // ----- table -------------------------------------------------
    const table = document.createElement("table");
    table.className = "admin-table";
    // thead with column headers
    const thead = document.createElement("thead");
    thead.innerHTML = `
      <tr>
        <th class="admin-col-student">Student</th>
        <th class="admin-col-email">Email</th>
        <th class="admin-col-grade">Grade</th>
        <th class="admin-col-interests">Interests</th>
        <th class="admin-col-received">Received</th>
        <th class="admin-col-status">Status</th>
      </tr>
    `;
    table.appendChild(thead);
    const tbody = document.createElement("tbody");
    if (!list.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.className = "admin-empty";
      td.colSpan = 6;
      td.textContent = items.length ? "No registrations match this search." : "No registrations yet.";
      tr.appendChild(td);
      tbody.appendChild(tr);
    } else {
      list.forEach(x => {
        const tr = document.createElement("tr");
        tr.className = "admin-row";
        td(tr, x.full_name, "admin-cell");
        const em = td(tr, x.email, "admin-cell"),
          a = document.createElement("a");
        a.href = "mailto:" + x.email;
        a.textContent = x.email;
        em.replaceChildren(a);
        td(tr, "Grade " + x.grade, "admin-cell");
        td(tr, x.interests, "admin-cell");
        td(tr, new Date(x.created_at).toLocaleString(), "admin-cell");
        const box = document.createElement("td"),
          s = document.createElement("select");
        s.className = "admin-status";
        s.setAttribute("aria-label", "Status for " + x.full_name);
        ["new", "reviewed", "accepted", "declined"].forEach(v => {
          const o = document.createElement("option");
          o.value = v;
          o.textContent = v[0].toUpperCase() + v.slice(1);
          o.selected = x.status === v;
          s.append(o);
        });
        s.addEventListener("change", async () => {
          s.disabled = true;
          const { error } = await db.from("member_registrations").update({ status: s.value }).eq("id", x.id);
          if (error) {
            say(error.message);
            s.value = x.status;
          } else {
            x.status = s.value;
          }
          s.disabled = false;
        });
        box.appendChild(s);
        tr.appendChild(box);
        tbody.appendChild(tr);
      });
    }
    table.appendChild(tbody);
    body.appendChild(table);
    // -------------------------------------------------------------
  }
  async function load() {
    count.textContent = "LOADING…";
    const { data, error } = await db.from("member_registrations")
      .select("id, full_name, email, grade, interests, status, created_at")
      .order("created_at", { ascending: false });
    if (error) throw error;
    items = data || [];
    render();
  }
  async function enter(user) {
    if (!allowed(user)) {
      await db.auth.signOut();
      toggle(false);
      say("This account does not have organizer access.");
      return;
    }
    toggle(true);
    msg.hidden = true;
    try {
      await load();
    } catch (e) {
      say(e.message || "Could not load registrations.");
      count.textContent = "COULD NOT LOAD";
    }
  }
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const b = form.querySelector('button[type="submit"]'),
      v = Object.fromEntries(new FormData(form));
    b.disabled = true;
    b.textContent = "Checking access…";
    try {
      const { data, error } = await db.auth.signInWithPassword({
        email: v.email.trim(),
        password: v.password,
      });
      if (error) throw error;
      if (!allowed(data.user)) {
        await db.auth.signOut();
        throw new Error("This account does not have organizer access.");
      }
      await enter(data.user);
      form.reset();
    } catch (e) {
      say(e.message || "Could not sign in.");
    } finally {
      b.disabled = false;
      b.innerHTML = 'Open portal <span>↗</span>';
    }
  });
  document.querySelector("#admin-signout").addEventListener("click", async () => {
    await db.auth.signOut();
    items = [];
    toggle(false);
  });
  search.addEventListener("input", render);
  db.auth.getSession().then(({ data, error }) => {
    if (error) say(error.message);
    else if (data.session?.user) enter(data.session.user);
  });
})();