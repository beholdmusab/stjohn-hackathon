const hackathons = [];
const projects = [];

function renderShowcase(name, items) {
  const shell = document.querySelector(`[data-carousel="${name}"]`);
  if (!shell) return;

  const track = shell.querySelector("[data-track]");
  const emptyState = shell.querySelector(`[data-empty="${name}"]`);
  const template = document.querySelector(
    `#${name.slice(0, -1)}-card-template`,
  );

  if (!track || !template) return;
  emptyState.hidden = items.length > 0;

  items.forEach((item, index) => {
    const card = template.content.firstElementChild.cloneNode(true);
    card.href = item.href;
    card
      .querySelector('[data-field="index"]')
      ?.append(String(index + 1).padStart(2, "0"));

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
        target.src = value;
        target.alt = item.imageAlt || "Project preview";
      } else {
        target.textContent = value;
      }
    });

    track.append(card);
  });

  if (items.length) {
    shell.classList.add("has-items");
    updateCarouselControls(shell);
  }
}

function updateCarouselControls(shell) {
  const viewport = shell.querySelector("[data-viewport]");
  const controls = shell.querySelector(".carousel-controls");
  if (!viewport || !controls) return;

  const canScroll = viewport.scrollWidth > viewport.clientWidth + 2;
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
  viewport.addEventListener("pointerdown", (event) => {
    if (viewport.scrollWidth <= viewport.clientWidth) return;
    pointerStart = { x: event.clientX, scrollLeft: viewport.scrollLeft };
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add("is-dragging");
  });
  viewport.addEventListener("pointermove", (event) => {
    if (!pointerStart) return;
    viewport.scrollLeft =
      pointerStart.scrollLeft - (event.clientX - pointerStart.x);
  });
  const stopDragging = () => {
    pointerStart = null;
    viewport.classList.remove("is-dragging");
  };
  viewport.addEventListener("pointerup", stopDragging);
  viewport.addEventListener("pointercancel", stopDragging);
  viewport.addEventListener("scroll", () => updateCarouselControls(shell), {
    passive: true,
  });
  window.addEventListener("resize", () => updateCarouselControls(shell));
});

renderShowcase("hackathons", hackathons);
renderShowcase("projects", projects);

const menuToggle = document.querySelector(".menu-toggle");
const mainNavigation = document.querySelector(".main-nav");
if (menuToggle && mainNavigation) {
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
      !event.target.closest("a") ||
      !window.matchMedia("(max-width: 760px)").matches
    )
      return;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    mainNavigation.dataset.open = "false";
  });
}

const form = document.querySelector("#registrationForm");
if (form) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const successMessage = document.querySelector("#successMessage");

    try {
      localStorage.setItem("stjhacks-interest", JSON.stringify(data));
      successMessage.textContent =
        "Your interest is saved in this browser only. It has not been sent to the club.";
      successMessage.classList.add("visible");
      form.reset();
    } catch {
      successMessage.textContent =
        "This browser blocked local saving. Your interest was not stored; contact the school using the email below.";
      successMessage.classList.add("visible");
    }
    successMessage.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
}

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
    { threshold: 0.15 },
  );
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}
