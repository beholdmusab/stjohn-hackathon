(() => {
  const config = window.STJHACKS_SUPABASE_CONFIG || {};
  const configured = Boolean(
    window.supabase?.createClient &&
    /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.url || "") &&
    config.anonKey &&
    !config.anonKey.includes("YOUR_"),
  );
  const app = document.querySelector("#member-app");
  const configMessage = document.querySelector("#member-config-message");

  if (!configured) {
    if (configMessage) configMessage.hidden = false;
    return;
  }

  const client = window.supabase.createClient(config.url, config.anonKey, {
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: true,
      persistSession: true,
    },
  });
  let currentUser = null;
  let currentProfile = null;
  let isAdmin = false;
  let profileCache = [];
  let memberFollowCache = [];
  let friendRequestCache = [];

  function showMessage(message, kind = "info") {
    const output = document.querySelector("#member-message");
    if (!output) return;
    output.textContent = message;
    output.dataset.kind = kind;
    output.hidden = false;
  }

  function clearMessage() {
    const output = document.querySelector("#member-message");
    if (output) output.hidden = true;
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function showView(name, updateUrl = true) {
    if (name === "admin" && !isAdmin) name = "dashboard";
    const target = document.querySelector(`[data-member-view="${name}"]`);
    if (!target) name = "dashboard";
    document.querySelectorAll("[data-member-view]").forEach((view) => {
      view.hidden = view.dataset.memberView !== name;
    });
    document.querySelectorAll("[data-member-view-link]").forEach((link) => {
      const active = link.dataset.memberViewLink === name;
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    if (updateUrl) history.replaceState(null, "", `#${name}`);
    clearMessage();
    refreshView(name);
  }

  async function runQuery(query, fallback = []) {
    const { data, error } = await query;
    if (error) throw error;
    return data || fallback;
  }

  function renderEmpty(container, message) {
    container.replaceChildren(element("p", "member-empty", message));
  }

  function renderMembers(profiles, follows, requests) {
    const container = document.querySelector("#member-directory");
    if (!container) return;
    profileCache = profiles;
    const search = document
      .querySelector("#member-search")
      ?.value.trim()
      .toLowerCase();
    const filtered = search
      ? profiles.filter((profile) =>
          `${profile.full_name} ${profile.username} ${(profile.interests || []).join(" ")}`
            .toLowerCase()
            .includes(search),
        )
      : profiles;
    if (!filtered.length) {
      renderEmpty(
        container,
        search
          ? "No members match that search."
          : "No member profiles to show yet.",
      );
      return;
    }

    const followsSet = new Set(follows.map((follow) => follow.followee_id));
    const requestMap = new Map(
      requests.map((request) => [
        request.recipient_id === currentUser.id
          ? request.sender_id
          : request.recipient_id,
        request,
      ]),
    );
    container.replaceChildren();
    filtered.forEach((profile) => {
      const card = element("article", "member-card");
      const initial = (profile.full_name || profile.username || "?")
        .slice(0, 1)
        .toUpperCase();
      const avatar = element("span", "member-avatar");
      if (profile.avatar_url && /^https:\/\//i.test(profile.avatar_url)) {
        const image = element("img", "");
        image.src = profile.avatar_url;
        image.alt = `${profile.full_name || profile.username} profile`;
        image.loading = "lazy";
        avatar.append(image);
      } else {
        avatar.textContent = initial;
      }
      card.append(avatar);
      card.append(element("p", "member-handle", `@${profile.username}`));
      card.append(element("h2", "", profile.full_name || profile.username));
      if (profile.bio) card.append(element("p", "member-bio", profile.bio));
      if (profile.interests?.length) {
        const interests = element("ul", "member-interest-tags");
        profile.interests.slice(0, 4).forEach((interest) => {
          interests.append(element("li", "", interest));
        });
        card.append(interests);
      }

      const actions = element("div", "member-card-actions");
      const followButton = element(
        "button",
        "small-action",
        followsSet.has(profile.id) ? "Following" : "Follow",
      );
      followButton.type = "button";
      followButton.dataset.action = followsSet.has(profile.id)
        ? "unfollow"
        : "follow";
      followButton.dataset.userId = profile.id;
      actions.append(followButton);

      const request = requestMap.get(profile.id);
      if (request?.status === "accepted") {
        actions.append(element("span", "relationship-state", "Connected"));
      } else if (request?.sender_id === currentUser.id) {
        actions.append(element("span", "relationship-state", "Request sent"));
      } else if (request?.recipient_id === currentUser.id) {
        actions.append(
          element("span", "relationship-state", "Respond in Friends"),
        );
      } else {
        const friendButton = element(
          "button",
          "small-action action-outline",
          "Add friend",
        );
        friendButton.type = "button";
        friendButton.dataset.action = "friend-request";
        friendButton.dataset.userId = profile.id;
        actions.append(friendButton);
      }
      card.append(actions);
      container.append(card);
    });
  }

  function profileName(id) {
    const profile = profileCache.find((item) => item.id === id);
    return profile?.full_name || profile?.username || "Member";
  }

  async function loadMembers() {
    const container = document.querySelector("#member-directory");
    if (!container) return;
    try {
      const [profiles, follows, requests] = await Promise.all([
        runQuery(
          client
            .from("profiles")
            .select("id,username,full_name,bio,avatar_url,interests")
            .neq("id", currentUser.id)
            .order("full_name")
            .limit(80),
        ),
        runQuery(
          client
            .from("follows")
            .select("followee_id")
            .eq("follower_id", currentUser.id),
        ),
        runQuery(
          client
            .from("friend_requests")
            .select("id,sender_id,recipient_id,status")
            .or(
              `sender_id.eq.${currentUser.id},recipient_id.eq.${currentUser.id}`,
            ),
        ),
      ]);
      profileCache = profiles;
      memberFollowCache = follows;
      friendRequestCache = requests;
      renderMembers(profiles, follows, requests);
    } catch (error) {
      showMessage(error.message || "Could not load member profiles.", "error");
      renderEmpty(container, "Member profiles could not be loaded.");
    }
  }

  async function loadFriends() {
    const requestsNode = document.querySelector("#friend-requests");
    const friendsNode = document.querySelector("#friend-list");
    try {
      const rows = await runQuery(
        client
          .from("friend_requests")
          .select("id,sender_id,recipient_id,status,created_at")
          .or(
            `sender_id.eq.${currentUser.id},recipient_id.eq.${currentUser.id}`,
          )
          .order("created_at", { ascending: false }),
      );
      const incoming = rows.filter(
        (row) =>
          row.recipient_id === currentUser.id && row.status === "pending",
      );
      const friends = rows.filter((row) => row.status === "accepted");
      const participantIds = [
        ...new Set(
          rows
            .flatMap((row) => [row.sender_id, row.recipient_id])
            .filter((id) => id !== currentUser.id),
        ),
      ];
      if (
        participantIds.some(
          (id) => !profileCache.some((profile) => profile.id === id),
        )
      ) {
        const participants = await runQuery(
          client
            .from("profiles")
            .select("id,username,full_name,bio,avatar_url,interests")
            .in("id", participantIds),
        );
        profileCache = [
          ...profileCache.filter(
            (profile) => !participantIds.includes(profile.id),
          ),
          ...participants,
        ];
      }
      requestsNode.replaceChildren();
      if (!incoming.length) renderEmpty(requestsNode, "No pending requests.");
      incoming.forEach((request) => {
        const row = element("div", "compact-row");
        row.append(element("strong", "", profileName(request.sender_id)));
        const accept = element("button", "small-action", "Accept");
        accept.type = "button";
        accept.dataset.action = "accept-friend";
        accept.dataset.requestId = request.id;
        const decline = element(
          "button",
          "small-action action-outline",
          "Decline",
        );
        decline.type = "button";
        decline.dataset.action = "decline-friend";
        decline.dataset.requestId = request.id;
        row.append(accept, decline);
        requestsNode.append(row);
      });
      friendsNode.replaceChildren();
      if (!friends.length)
        renderEmpty(friendsNode, "Your connections will appear here.");
      friends.forEach((friend) => {
        const otherId =
          friend.sender_id === currentUser.id
            ? friend.recipient_id
            : friend.sender_id;
        friendsNode.append(element("div", "compact-row", profileName(otherId)));
      });
    } catch (error) {
      showMessage(error.message || "Could not load friend requests.", "error");
    }
  }

  async function loadProjects() {
    const container = document.querySelector("#member-project-list");
    try {
      const projects = await runQuery(
        client
          .from("projects")
          .select(
            "id,title,description,preview_url,technologies,owner_id,created_at",
          )
          .eq("status", "published")
          .eq("visibility", "public")
          .order("created_at", { ascending: false }),
      );
      if (!projects.length) {
        renderEmpty(container, "No public projects have been published yet.");
      } else {
        container.replaceChildren();
        projects.forEach((project) => {
          const card = element("article", "member-card workspace-project-card");
          if (project.preview_url && /^https:\/\//i.test(project.preview_url)) {
            const image = element("img", "workspace-project-image");
            image.src = project.preview_url;
            image.alt = `${project.title} project preview`;
            image.loading = "lazy";
            card.append(image);
          }
          card.append(element("p", "member-handle", "MEMBER PROJECT"));
          card.append(element("h2", "", project.title));
          card.append(element("p", "member-bio", project.description));
          if (project.technologies?.length) {
            const tags = element("ul", "member-interest-tags");
            project.technologies.forEach((technology) =>
              tags.append(element("li", "", technology)),
            );
            card.append(tags);
          }
          if (project.owner_id !== currentUser.id) {
            const requestButton = element(
              "button",
              "small-action",
              "Request to collaborate",
            );
            requestButton.type = "button";
            requestButton.dataset.action = "project-request";
            requestButton.dataset.projectId = project.id;
            card.append(requestButton);
          }
          container.append(card);
        });
      }

      await loadProjectInbox();
    } catch (error) {
      renderEmpty(container, "Projects could not be loaded.");
      showMessage(error.message || "Could not load projects.", "error");
    }
  }

  async function loadProjectInbox() {
    const inbox = document.querySelector("#project-inbox");
    if (!inbox) return;
    try {
      const ownedProjects = await runQuery(
        client
          .from("projects")
          .select("id,title")
          .eq("owner_id", currentUser.id),
      );
      if (!ownedProjects.length) {
        renderEmpty(
          inbox,
          "Publish a project to receive collaboration requests.",
        );
        return;
      }
      const requests = await runQuery(
        client
          .from("project_requests")
          .select("id,project_id,member_id,status,created_at")
          .in(
            "project_id",
            ownedProjects.map((project) => project.id),
          )
          .eq("status", "pending"),
      );
      if (!requests.length) {
        renderEmpty(inbox, "No pending collaboration requests.");
        return;
      }
      const memberIds = [
        ...new Set(requests.map((request) => request.member_id)),
      ];
      const requesterProfiles = await runQuery(
        client
          .from("profiles")
          .select("id,username,full_name")
          .in("id", memberIds),
      );
      profileCache = [
        ...profileCache.filter((profile) => !memberIds.includes(profile.id)),
        ...requesterProfiles,
      ];
      inbox.replaceChildren();
      requests.forEach((request) => {
        const row = element("div", "compact-row");
        const project = ownedProjects.find(
          (item) => item.id === request.project_id,
        );
        row.append(
          element(
            "strong",
            "",
            `${profileName(request.member_id)} · ${project?.title || "Project"}`,
          ),
        );
        const accept = element("button", "small-action", "Accept");
        accept.type = "button";
        accept.dataset.action = "project-request-accept";
        accept.dataset.requestId = request.id;
        const decline = element(
          "button",
          "small-action action-outline",
          "Decline",
        );
        decline.type = "button";
        decline.dataset.action = "project-request-decline";
        decline.dataset.requestId = request.id;
        row.append(accept, decline);
        inbox.append(row);
      });
    } catch (error) {
      renderEmpty(inbox, "Collaboration requests could not be loaded.");
      showMessage(
        error.message || "Could not load collaboration requests.",
        "error",
      );
    }
  }

  async function loadHackathons() {
    const container = document.querySelector("#member-hackathon-list");
    try {
      const allEvents = await runQuery(
        client
          .from("hackathons")
          .select(
            "id,title,theme,description,starts_at,ends_at,eligibility,rules",
          )
          .eq("status", "published")
          .order("starts_at", { ascending: true }),
      );
      const events = allEvents.filter(
        (event) => !event.starts_at || new Date(event.starts_at) >= new Date(),
      );
      if (!events.length) {
        renderEmpty(container, "No hackathons have been announced yet.");
        return;
      }
      container.replaceChildren();
      events.forEach((event) => {
        const card = element("article", "member-event-card");
        const details = element("div", "member-event-copy");
        details.append(
          element("p", "member-handle", event.theme || "CLUB CHALLENGE"),
        );
        details.append(element("h2", "", event.title));
        details.append(element("p", "member-bio", event.description));
        if (event.eligibility)
          details.append(
            element("p", "event-meta", `Eligibility: ${event.eligibility}`),
          );
        const date = event.starts_at
          ? new Intl.DateTimeFormat(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(new Date(event.starts_at))
          : "Details to be announced";
        card.append(element("span", "event-date", date), details);
        container.append(card);
      });
    } catch (error) {
      renderEmpty(container, "Hackathons could not be loaded.");
      showMessage(error.message || "Could not load hackathons.", "error");
    }
  }

  async function loadNotifications() {
    const container = document.querySelector("#notification-list");
    const compact = document.querySelector("#dashboard-notifications");
    try {
      const notifications = await runQuery(
        client
          .from("notifications")
          .select("id,type,body,read_at,created_at")
          .order("created_at", { ascending: false })
          .limit(50),
      );
      const unread = notifications.filter(
        (notification) => !notification.read_at,
      ).length;
      document.querySelector("#unread-count").textContent = String(unread);
      const navCount = document.querySelector("#nav-unread");
      navCount.textContent = String(unread);
      navCount.hidden = unread === 0;
      [container, compact].forEach((node) => {
        node.replaceChildren();
        if (!notifications.length) renderEmpty(node, "No new activity yet.");
        notifications
          .slice(0, node === compact ? 4 : 50)
          .forEach((notification) => {
            const row = element(
              "article",
              `notification-row${notification.read_at ? "" : " unread"}`,
            );
            row.append(element("p", "", notification.body));
            row.append(
              element(
                "time",
                "",
                new Intl.DateTimeFormat(undefined, {
                  dateStyle: "medium",
                }).format(new Date(notification.created_at)),
              ),
            );
            if (!notification.read_at) {
              const mark = element("button", "quiet-action", "Mark read");
              mark.type = "button";
              mark.dataset.action = "mark-read";
              mark.dataset.notificationId = notification.id;
              row.append(mark);
            }
            node.append(row);
          });
      });
    } catch (error) {
      showMessage(error.message || "Could not load notifications.", "error");
    }
  }

  async function loadProfile() {
    const { data: profile, error } = await client
      .from("profiles")
      .select(
        "id,username,full_name,bio,avatar_url,interests,onboarding_complete",
      )
      .eq("id", currentUser.id)
      .single();
    if (error) throw error;
    currentProfile = profile;
    document.querySelectorAll("[data-member-name]").forEach((node) => {
      node.textContent = profile.full_name.split(" ")[0] || profile.username;
    });
    document.querySelector("#member-short-name").textContent =
      profile.full_name || profile.username;
    const avatar = document.querySelector("#member-avatar");
    avatar.replaceChildren();
    if (profile.avatar_url && /^https:\/\//i.test(profile.avatar_url)) {
      const image = element("img", "", "");
      image.src = profile.avatar_url;
      image.alt = "";
      avatar.append(image);
    } else {
      avatar.textContent = (profile.full_name || profile.username || "M")
        .slice(0, 1)
        .toUpperCase();
    }
    document.querySelector("#settings-email").textContent =
      currentUser.email || "—";
    const form = document.querySelector("#member-profile-form");
    form.elements.full_name.value = profile.full_name || "";
    form.elements.username.value = profile.username || "";
    form.elements.avatar_url.value = profile.avatar_url || "";
    form.elements.bio.value = profile.bio || "";
    form.elements.interests.value = (profile.interests || []).join(", ");
  }

  async function refreshView(name) {
    try {
      if (name === "members") await loadMembers();
      if (name === "friends") await loadFriends();
      if (name === "projects") await loadProjects();
      if (name === "hackathons") await loadHackathons();
      if (name === "notifications" || name === "dashboard")
        await loadNotifications();
    } catch (error) {
      showMessage(error.message || "Could not refresh this view.", "error");
    }
  }

  async function handleAction(button) {
    const { action, userId, requestId, projectId, notificationId } =
      button.dataset;
    button.disabled = true;
    let result;
    if (action === "follow") {
      result = await client
        .from("follows")
        .insert({ follower_id: currentUser.id, followee_id: userId });
    } else if (action === "unfollow") {
      result = await client
        .from("follows")
        .delete()
        .eq("follower_id", currentUser.id)
        .eq("followee_id", userId);
    } else if (action === "friend-request") {
      result = await client
        .from("friend_requests")
        .insert({ sender_id: currentUser.id, recipient_id: userId });
    } else if (action === "accept-friend" || action === "decline-friend") {
      result = await client
        .from("friend_requests")
        .update({
          status: action === "accept-friend" ? "accepted" : "declined",
        })
        .eq("id", requestId)
        .eq("recipient_id", currentUser.id);
    } else if (action === "project-request") {
      result = await client
        .from("project_requests")
        .insert({ project_id: projectId, member_id: currentUser.id });
    } else if (
      action === "project-request-accept" ||
      action === "project-request-decline"
    ) {
      result = await client
        .from("project_requests")
        .update({
          status: action === "project-request-accept" ? "accepted" : "declined",
        })
        .eq("id", requestId);
    } else if (action === "mark-read") {
      result = await client
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("id", notificationId);
    }
    button.disabled = false;
    if (result?.error) {
      showMessage(result.error.message, "error");
      return;
    }
    showMessage("Updated.", "success");
    const view = document.querySelector("[data-member-view]:not([hidden])")
      ?.dataset.memberView;
    if (view) await refreshView(view);
  }

  app.addEventListener("click", (event) => {
    const link = event.target.closest("[data-member-view-link]");
    if (!link) return;
    event.preventDefault();
    showView(link.dataset.memberViewLink);
  });
  document.querySelector("#member-app").addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (button)
      handleAction(button).catch((error) =>
        showMessage(error.message, "error"),
      );
  });
  document.querySelector("#member-search")?.addEventListener("input", () => {
    renderMembers(profileCache, memberFollowCache, friendRequestCache);
  });

  document
    .querySelector("#member-profile-form")
    .addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const values = Object.fromEntries(new FormData(form));
      const { error } = await client
        .from("profiles")
        .update({
          full_name: values.full_name.trim(),
          username: values.username.trim().toLowerCase(),
          avatar_url: values.avatar_url.trim() || null,
          bio: values.bio.trim(),
          interests: values.interests
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean)
            .slice(0, 8),
        })
        .eq("id", currentUser.id);
      if (error) showMessage(error.message, "error");
      else {
        showMessage("Profile saved.", "success");
        await loadProfile();
      }
    });

  document
    .querySelector("#mark-all-read")
    .addEventListener("click", async () => {
      const { error } = await client
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .is("read_at", null);
      if (error) showMessage(error.message, "error");
      else await loadNotifications();
    });

  const publishForm = (formId, table, mapper) => {
    document.querySelector(formId).addEventListener("submit", async (event) => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(event.currentTarget));
      const { error } = await client.from(table).insert(mapper(values));
      if (error) showMessage(error.message, "error");
      else {
        event.currentTarget.reset();
        showMessage("Published.", "success");
        if (table === "projects") await refreshView("projects");
        if (table === "hackathons") await refreshView("hackathons");
      }
    });
  };
  publishForm("#admin-hackathon-form", "hackathons", (values) => ({
    title: values.title.trim(),
    theme: values.theme.trim(),
    description: values.description.trim(),
    starts_at: values.starts_at
      ? new Date(values.starts_at).toISOString()
      : null,
    created_by: currentUser.id,
    status: "published",
  }));
  publishForm("#admin-project-form", "projects", (values) => ({
    title: values.title.trim(),
    description: values.description.trim(),
    preview_url: values.preview_url.trim() || null,
    technologies: values.technologies
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean)
      .slice(0, 10),
    owner_id: currentUser.id,
    visibility: "public",
    status: "published",
  }));
  publishForm("#admin-announcement-form", "announcements", (values) => ({
    title: values.title.trim(),
    body: values.body.trim(),
    published_at: values.published_at
      ? new Date(values.published_at).toISOString()
      : new Date().toISOString(),
    created_by: currentUser.id,
    status: "published",
  }));

  async function boot() {
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    currentUser = data.session?.user;
    if (!currentUser) {
      window.location.replace(
        `login.html?next=dashboard.html${window.location.hash}`,
      );
      return;
    }
    const { data: profile, error: profileError } = await client
      .from("profiles")
      .select("id,username,full_name,bio,interests,onboarding_complete")
      .eq("id", currentUser.id)
      .maybeSingle();
    if (profileError) throw profileError;
    if (!profile?.onboarding_complete) {
      window.location.replace("profile-setup.html");
      return;
    }
    currentProfile = profile;
    isAdmin = currentUser.app_metadata?.role === "admin";
    if (isAdmin) {
      document.querySelector("#admin-nav").hidden = false;
      document.querySelector('[data-member-view="admin"]').hidden = false;
    }
    app.hidden = false;
    await loadProfile();
    const initialView = window.location.hash.slice(1) || "dashboard";
    showView(initialView, false);
    client.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        window.location.replace("login.html");
      }
    });
  }

  document.querySelector("#sign-out").addEventListener("click", async () => {
    const { error } = await client.auth.signOut();
    if (error) showMessage(error.message, "error");
    else window.location.replace("index.html");
  });
  document
    .querySelector("#settings-sign-out")
    .addEventListener("click", async () => {
      const { error } = await client.auth.signOut();
      if (error) showMessage(error.message, "error");
      else window.location.replace("index.html");
    });

  boot().catch((error) => {
    app.hidden = false;
    showMessage(
      error.message || "Member workspace could not be loaded.",
      "error",
    );
  });
})();
