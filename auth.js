(() => {
  const config = window.STJHACKS_SUPABASE_CONFIG || {};
  const ready = Boolean(
    window.supabase?.createClient &&
    /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.url || "") &&
    config.anonKey &&
    !config.anonKey.includes("YOUR_"),
  );
  const client = ready
    ? window.supabase.createClient(config.url, config.anonKey, {
        auth: {
          autoRefreshToken: true,
          detectSessionInUrl: true,
          persistSession: true,
        },
      })
    : null;

  function showMessage(message, kind = "info") {
    const output = document.querySelector("[data-auth-message]");
    if (!output) return;
    output.textContent = message;
    output.dataset.kind = kind;
    output.hidden = false;
  }

  function setBusy(form, busy) {
    const button = form.querySelector("button[type='submit']");
    if (!button) return;
    button.disabled = busy;
    button.setAttribute("aria-busy", String(busy));
    if (busy) {
      button.dataset.label = button.textContent.trim();
      button.textContent = "Please wait...";
    } else if (button.dataset.label) {
      button.textContent = button.dataset.label;
      delete button.dataset.label;
    }
  }

  function requireClient() {
    if (client) return client;
    showMessage(
      "Member access is not connected yet. A site administrator must add the Supabase project URL and public anon key, then apply the database setup.",
      "error",
    );
    return null;
  }

  async function redirectAfterLogin(authClient, user) {
    const { data: profile, error } = await authClient
      .from("profiles")
      .select("onboarding_complete")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      showMessage(
        "Your account is signed in, but the member profile could not be loaded. Contact the club or try again.",
        "error",
      );
      return;
    }
    if (!profile?.onboarding_complete) {
      window.location.assign("profile-setup.html");
      return;
    }
    const requested =
      new URLSearchParams(window.location.search).get("next") || "";
    const safeDestination =
      /^dashboard\.html(?:#(?:dashboard|members|friends|projects|hackathons|notifications|profile|settings))?$/.test(
        requested,
      )
        ? requested
        : "dashboard.html";
    window.location.assign(safeDestination);
  }

  async function handleRegister(form) {
    const authClient = requireClient();
    if (!authClient) return;

    const values = Object.fromEntries(new FormData(form));
    if (values.password !== values.confirmPassword) {
      showMessage("Passwords do not match.", "error");
      return;
    }
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(values.username)) {
      showMessage(
        "Choose a username with 3 to 24 letters, numbers, or underscores.",
        "error",
      );
      return;
    }

    setBusy(form, true);
    const { data, error } = await authClient.auth.signUp({
      email: values.email.trim(),
      password: values.password,
      options: {
        data: {
          full_name: values.fullName.trim(),
          username: values.username.trim().toLowerCase(),
        },
        emailRedirectTo: new URL("profile-setup.html", window.location.href)
          .href,
      },
    });
    setBusy(form, false);

    if (error) {
      showMessage(error.message, "error");
      return;
    }
    if (data.session && data.user) {
      window.location.assign("profile-setup.html");
      return;
    }
    showMessage(
      "Check your email for a verification link. After verifying, you can finish setting up your profile.",
      "success",
    );
    form.reset();
  }

  async function handleLogin(form) {
    const authClient = requireClient();
    if (!authClient) return;
    const values = Object.fromEntries(new FormData(form));
    setBusy(form, true);
    const { data, error } = await authClient.auth.signInWithPassword({
      email: values.email.trim(),
      password: values.password,
    });
    setBusy(form, false);
    if (error) {
      showMessage(error.message, "error");
      return;
    }
    await redirectAfterLogin(authClient, data.user);
  }

  async function handleForgotPassword(form) {
    const authClient = requireClient();
    if (!authClient) return;
    const values = Object.fromEntries(new FormData(form));
    setBusy(form, true);
    const { error } = await authClient.auth.resetPasswordForEmail(
      values.email.trim(),
      { redirectTo: new URL("reset-password.html", window.location.href).href },
    );
    setBusy(form, false);
    if (error) {
      showMessage(error.message, "error");
      return;
    }
    showMessage(
      "If an account exists for that address, a password reset link is on its way.",
      "success",
    );
    form.reset();
  }

  async function handleResetPassword(form) {
    const authClient = requireClient();
    if (!authClient) return;
    const values = Object.fromEntries(new FormData(form));
    if (values.password !== values.confirmPassword) {
      showMessage("Passwords do not match.", "error");
      return;
    }
    setBusy(form, true);
    const { error } = await authClient.auth.updateUser({
      password: values.password,
    });
    setBusy(form, false);
    if (error) {
      showMessage(error.message, "error");
      return;
    }
    showMessage("Password updated. You can now sign in.", "success");
    form.reset();
  }

  async function handleProfileSetup(form) {
    const authClient = requireClient();
    if (!authClient) return;
    const { data: sessionData } = await authClient.auth.getSession();
    const user = sessionData.session?.user;
    if (!user) {
      window.location.replace("login.html?next=profile-setup.html");
      return;
    }

    const values = Object.fromEntries(new FormData(form));
    setBusy(form, true);
    const { error } = await authClient
      .from("profiles")
      .update({
        full_name: values.fullName.trim(),
        username: values.username.trim().toLowerCase(),
        bio: values.bio.trim(),
        interests: values.interests
          .split(",")
          .map((interest) => interest.trim())
          .filter(Boolean)
          .slice(0, 8),
        onboarding_complete: true,
      })
      .eq("id", user.id);
    setBusy(form, false);

    if (error) {
      showMessage(error.message, "error");
      return;
    }
    window.location.assign("dashboard.html");
  }

  const handlers = {
    register: handleRegister,
    login: handleLogin,
    "forgot-password": handleForgotPassword,
    "reset-password": handleResetPassword,
    "profile-setup": handleProfileSetup,
  };

  document.querySelectorAll("form[data-auth-form]").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const handler = handlers[form.dataset.authForm];
      if (!handler) return;
      try {
        await handler(form);
      } catch {
        setBusy(form, false);
        showMessage(
          "We could not complete that request. Check the connection and try again.",
          "error",
        );
      }
    });
  });

  if (!client && document.querySelector("form[data-auth-form]")) {
    showMessage(
      "Member access is waiting for Supabase setup. Public pages remain available; configure the project URL and public anon key to enable accounts.",
      "error",
    );
  }

  const password = document.querySelector("#password");
  const confirmation = document.querySelector("#confirmPassword");
  if (password && confirmation) {
    confirmation.addEventListener("input", () => {
      confirmation.setCustomValidity(
        confirmation.value && confirmation.value !== password.value
          ? "Passwords do not match."
          : "",
      );
    });
    password.addEventListener("input", () => {
      if (confirmation.value) {
        confirmation.setCustomValidity(
          confirmation.value !== password.value
            ? "Passwords do not match."
            : "",
        );
      }
    });
  }

  const profileForm = document.querySelector(
    '[data-auth-form="profile-setup"]',
  );
  if (profileForm) {
    (async () => {
      const authClient = requireClient();
      if (!authClient) return;
      const { data } = await authClient.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        window.location.replace("login.html?next=profile-setup.html");
        return;
      }
      profileForm.elements.fullName.value = user.user_metadata?.full_name || "";
      profileForm.elements.username.value = user.user_metadata?.username || "";
    })();
  }
})();
