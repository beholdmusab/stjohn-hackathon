const emptyStates = new Map(
  [...document.querySelectorAll("[data-carousel]")].map((shell) => [
    shell.dataset.carousel,
    shell.querySelector(`[data-empty="${shell.dataset.carousel}"]`),
  ]),
);
const publicSupabaseConfig = window.STJHACKS_SUPABASE_CONFIG || {};
const publicDataClient =
  window.supabase?.createClient &&
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(
    publicSupabaseConfig.url || "",
  ) &&
  publicSupabaseConfig.anonKey &&
  !publicSupabaseConfig.anonKey.includes("YOUR_")
    ? window.supabase.createClient(
        publicSupabaseConfig.url,
        publicSupabaseConfig.anonKey,
        {
          auth: {
            autoRefreshToken: false,
            detectSessionInUrl: false,
            persistSession: false,
          },
        },
      )
    : null;

function showCarouselSkeletons(name) {
  const shell = document.querySelector(`[data-carousel="${name}"]`);
  const track = shell?.querySelector("[data-track]");
  const viewport = shell?.querySelector("[data-viewport]");
  const emptyState = emptyStates.get(name);
  const skeletonTemplate = document.querySelector(`#${name}-skeleton-template`);
  if (!shell || !track || !viewport || !emptyState || !skeletonTemplate) return;

  shell.dataset.state = "loading";
  shell.classList.remove("has-items");
  viewport.setAttribute("aria-busy", "true");
  viewport.scrollLeft = 0;
  track.replaceChildren();
  emptyState.hidden = true;
  for (let index = 0; index < 5; index += 1) {
    track.append(skeletonTemplate.content.firstElementChild.cloneNode(true));
  }
  updateCarouselControls(shell);
}

function renderShowcase(name, items) {
  const shell = document.querySelector(`[data-carousel="${name}"]`);
  if (!shell) return;

  const track = shell.querySelector("[data-track]");
  const emptyState = emptyStates.get(name);
  const template = document.querySelector(
    `#${name.slice(0, -1)}-card-template`,
  );
  if (!track || !emptyState || !template) return;

  const viewport = shell.querySelector("[data-viewport]");
  if (viewport) viewport.scrollLeft = 0;
  track.replaceChildren();
  emptyState.hidden = items.length > 0;
  shell.dataset.state = items.length > 0 ? "ready" : "empty";
  shell.querySelector("[data-viewport]").setAttribute("aria-busy", "false");
  if (items.length === 0) track.append(emptyState);
  items.forEach((item) => {
    const card = template.content.firstElementChild.cloneNode(true);
    card.href = item.href;

    Object.entries(item).forEach(([field, value]) => {
      const target = card.querySelector(`[data-field="${field}"]`);
      if (!target || field === "href") return;

      if (field === "technologies") {
        value.forEach((technology) => {
          const tag = document.createElement("li");
          tag.textContent = technology;
          target.append(tag);
        });
      } else if (field === "image") {
        if (value) target.src = value;
        target.alt = item.imageAlt || "";
      } else {
        target.textContent = value;
      }
    });

    track.append(card);
  });

  shell.classList.toggle("has-items", items.length > 0);
  updateCarouselControls(shell);
}

function updateCarouselControls(shell) {
  const viewport = shell.querySelector("[data-viewport]");
  const controls = shell.querySelector(".carousel-controls");
  if (!viewport || !controls) return;

  const canScroll =
    shell.classList.contains("has-items") &&
    viewport.scrollWidth > viewport.clientWidth + 2;
  controls.hidden = !canScroll;
  controls.querySelector('[data-direction="previous"]').disabled =
    viewport.scrollLeft <= 2;
  controls.querySelector('[data-direction="next"]').disabled =
    viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 2;
}

document.querySelectorAll("[data-carousel]").forEach((shell) => {
  const viewport = shell.querySelector("[data-viewport]");
  if (!viewport) return;

  shell.querySelectorAll("[data-direction]").forEach((button) => {
    button.addEventListener("click", () => {
      const direction = button.dataset.direction === "next" ? 1 : -1;
      viewport.scrollBy({
        left: direction * viewport.clientWidth * 0.8,
        behavior: "smooth",
      });
    });
  });

  let pointerStart = null;
  let dragged = false;
  let suppressClick = false;
  viewport.addEventListener("dragstart", (event) => event.preventDefault());
  viewport.addEventListener("pointerdown", (event) => {
    if (viewport.scrollWidth <= viewport.clientWidth || event.button !== 0)
      return;
    pointerStart = { x: event.clientX, scrollLeft: viewport.scrollLeft };
    dragged = false;
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add("is-dragging");
  });
  viewport.addEventListener("pointermove", (event) => {
    if (!pointerStart) return;
    const distance = event.clientX - pointerStart.x;
    if (Math.abs(distance) > 5) {
      dragged = true;
      event.preventDefault();
    }
    viewport.scrollLeft = pointerStart.scrollLeft - distance;
  });
  const stopDragging = () => {
    if (dragged) suppressClick = true;
    pointerStart = null;
    viewport.classList.remove("is-dragging");
  };
  viewport.addEventListener("pointerup", stopDragging);
  viewport.addEventListener("pointercancel", stopDragging);
  viewport.addEventListener(
    "click",
    (event) => {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
    },
    true,
  );
  viewport.addEventListener("scroll", () => updateCarouselControls(shell), {
    passive: true,
  });
  window.addEventListener("resize", () => updateCarouselControls(shell));
});

async function loadShowcases() {
  showCarouselSkeletons("hackathons");
  showCarouselSkeletons("projects");

  const [loadedHackathons, loadedProjects] = await Promise.all([
    loadShowcaseItems("data/hackathons.json", "hackathon"),
    loadShowcaseItems("data/projects.json", "project"),
  ]);
  renderShowcase("hackathons", loadedHackathons);
  renderShowcase("projects", loadedProjects);
}

async function loadShowcaseItems(source, kind) {
  if (publicDataClient) {
    const table = kind === "hackathon" ? "hackathons" : "projects";
    const columns =
      kind === "hackathon"
        ? "id,title,theme,description,starts_at"
        : "id,title,description,preview_url,technologies";
    let query = publicDataClient
      .from(table)
      .select(columns)
      .eq("status", "published");
    if (kind === "project") query = query.eq("visibility", "public");
    if (kind === "hackathon")
      query = query.order("starts_at", { ascending: true });
    else query = query.order("created_at", { ascending: false });

    const { data, error } = await query;
    if (!error && Array.isArray(data)) {
      return data.map((record) => ({
        title: record.title,
        description: record.description,
        category: kind === "hackathon" ? "HACKATHON" : "MEMBER PROJECT",
        href: `item.html?kind=${kind}&id=${encodeURIComponent(record.id)}`,
        ...(kind === "hackathon"
          ? {
              theme: record.theme || "CLUB CHALLENGE",
              meta: record.starts_at
                ? new Intl.DateTimeFormat(undefined, {
                    dateStyle: "medium",
                  }).format(new Date(record.starts_at))
                : "DETAILS IN EVENT BRIEF",
            }
          : {
              image: record.preview_url || undefined,
              imageAlt: record.title
                ? `${record.title} project preview`
                : "Project preview",
              imageLabel: "PROJECT PREVIEW",
              technologies: record.technologies || [],
            }),
      }));
    }
  }

  try {
    const response = await fetch(source, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return [];
    const items = await response.json();
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

loadShowcases();

async function loadPublicAnnouncements() {
  const container = document.querySelector("#public-announcements");
  if (!container || !publicDataClient) return;
  try {
    const { data: announcements, error } = await publicDataClient
      .from("announcements")
      .select("id,title,body,published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(4);
    if (error) return;
    if (!announcements?.length) return;
    container.replaceChildren();
    announcements.forEach((announcement) => {
      const card = document.createElement("article");
      card.className = "club-note";
      const date = document.createElement("time");
      date.dateTime = announcement.published_at;
      date.textContent = new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
      }).format(new Date(announcement.published_at));
      const title = document.createElement("h4");
      title.textContent = announcement.title;
      const body = document.createElement("p");
      body.textContent = announcement.body;
      card.append(date, title, body);
      container.append(card);
    });
  } catch {
    return;
  }
}

loadPublicAnnouncements();

const menuToggle = document.querySelector(".menu-toggle");
const mainNavigation = document.querySelector(".main-nav");
if (menuToggle && mainNavigation) {
  const closeMenu = () => {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    mainNavigation.dataset.open = "false";
  };

  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute(
      "aria-label",
      isOpen ? "Open navigation" : "Close navigation",
    );
    mainNavigation.dataset.open = String(!isOpen);
  });
  mainNavigation.addEventListener("click", (event) => {
    if (
      event.target.closest("a") &&
      window.matchMedia("(max-width: 760px)").matches
    )
      closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });
  document.addEventListener("click", (event) => {
    if (menuToggle.getAttribute("aria-expanded") !== "true") return;
    if (
      !mainNavigation.contains(event.target) &&
      !menuToggle.contains(event.target)
    )
      closeMenu();
  });
}

const pageSections = [...document.querySelectorAll("[data-section-number]")];
const currentNumber = document.querySelector("#section-current-number");
const currentTitle = document.querySelector("#section-current-title");
const progressFill = document.querySelector("#reading-progress-fill");
const header = document.querySelector(".site-header");
let scrollFrame = 0;

function updatePagePosition() {
  const pageHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress =
    pageHeight > 0 ? Math.min(window.scrollY / pageHeight, 1) : 0;
  if (progressFill) progressFill.style.transform = `scaleX(${progress})`;
  header?.classList.toggle("is-scrolled", window.scrollY > 8);

  let activeSection = pageSections[0];
  const marker = (header?.getBoundingClientRect().height || 0) + 60;
  pageSections.forEach((section) => {
    if (section.getBoundingClientRect().top <= marker) activeSection = section;
  });
  if (
    window.scrollY + window.innerHeight >=
    document.documentElement.scrollHeight - 2
  ) {
    activeSection = pageSections.at(-1);
  }
  if (activeSection) {
    if (currentNumber)
      currentNumber.textContent = activeSection.dataset.sectionNumber;
    if (currentTitle)
      currentTitle.textContent = activeSection.dataset.sectionTitle;
    document.querySelectorAll('.main-nav a[href^="#"]').forEach((link) => {
      if (link.getAttribute("href") === `#${activeSection.id}`) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }
  scrollFrame = 0;
}

function requestPagePositionUpdate() {
  if (scrollFrame) return;
  scrollFrame = window.requestAnimationFrame(updatePagePosition);
}

window.addEventListener("scroll", requestPagePositionUpdate, { passive: true });
window.addEventListener("resize", requestPagePositionUpdate);
updatePagePosition();

const copyrightYear = document.querySelector("#copyright-year");
if (copyrightYear) copyrightYear.textContent = String(new Date().getFullYear());

const revealItems = document.querySelectorAll("[data-reveal]");
if ("IntersectionObserver" in window && revealItems.length) {
  const observer = new IntersectionObserver(
    (entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        currentObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.12 },
  );
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}
