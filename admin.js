(() => {
  const c = window.STJHACKS_SUPABASE_CONFIG || {},
    login = document.querySelector("#admin-login"),
    app = document.querySelector("#admin-app"),
    form = document.querySelector("#admin-login-form"),
    msg = document.querySelector("#admin-message"),
    body = document.querySelector("#registration-rows"),
    count = document.querySelector("#registration-count"),
    search = document.querySelector("#registration-search");

  // Initialise Supabase client with the config from the page
  const db = window.supabase.createClient(c.url, c.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });

  const allowed = u => ["organizer", "admin"].includes(u?.app_metadata?.role);

  const toggle = v => { login.hidden = v; app.hidden = !v; };
  const td = (tr, t) => { const n = document.createElement("td"); n.textContent = t || "-"; tr.append(n); return n; };
  function render() {
    const q = (search.value || "").trim().toLowerCase(),
      list = items.filter(x =>
        (x.full_name + " " + x.email + " " + x.grade + " " + x.interests).toLowerCase().includes(q),
      );
    count.textContent = list.length + " REGISTRATION" + (list.length === 1 ? "" : "S");
    body.replaceChildren();
    if (!list.length) {
      const tr = document.createElement("tr"),
        n = document.createElement("td");
      n.colSpan = 6;
      n.className = "admin-empty";
      n.textContent = items.length ? "No registrations match this search." : "No registrations yet.";
      tr.append(n);
      body.append(tr);
      return;
    }
    list.forEach(x => {
      const tr = document.createElement("tr");
      td(tr, x.full_name);
      const em = td(tr, x.email),
        a = document.createElement("a");
      a.href = "mailto:" + x.email;
      a.textContent = x.email;
      em.replaceChildren(a);
      td(tr, "Grade " + x.grade);
      td(tr, x.interests);
      td(tr, new Date(x.created_at).toLocaleString());
      const box = document.createElement("td"),
        s = document.createElement("select");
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
      box.append(s);
      tr.append(box);
      body.append(tr);
    });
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