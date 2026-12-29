"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

function Skeleton({ kind, variant = 0 }) {
  return (
    <div className={`carousel-skeleton ${kind}-skeleton skeleton-variant-${variant % 5}`} aria-hidden="true">
      <div className="skeleton-media">
        {kind === "project" && <><span className="skeleton-chip-art" /><span className="skeleton-media-note">IN THE WORKSHOP</span></>}
      </div>
      <div className="skeleton-copy">
        <span className="skeleton-line skeleton-label" />
        <span className="skeleton-line skeleton-title" />
        <span className="skeleton-line skeleton-description" />
        <span className="skeleton-line skeleton-description short" />
        {kind === "project" && (
          <div className="skeleton-tags"><i /><i /><i /></div>
        )}
        {kind !== "project" && <span className="skeleton-link" />}
      </div>
    </div>
  );
}

export default function Carousel({ name, items, loading, emptyState, renderCard }) {
  const shellRef = useRef(null);
  const viewportRef = useRef(null);
  const pointer = useRef(null);
  const suppressClick = useRef(false);
  const paused = useRef(false);
  const inView = useRef(false);
  const animationFrame = useRef(null);
  const lastFrame = useRef(0);
  const [controls, setControls] = useState({ hidden: true, prev: false, next: false });
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const isHackathonCarousel = name === "hackathons";
  const showProjectPlaceholders = name === "projects" && !loading && items.length === 0;

  const updateControls = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const hasCards = items.length > 0 || showProjectPlaceholders;
    const canScroll = hasCards && viewport.scrollWidth > viewport.clientWidth + 2;
    setControls({
      hidden: isHackathonCarousel ? items.length < 2 : !canScroll,
      prev: isHackathonCarousel ? activeIndex <= 0 : false,
      next: isHackathonCarousel ? activeIndex >= items.length - 1 : false,
    });
  }, [items.length, showProjectPlaceholders, isHackathonCarousel, activeIndex]);

  useEffect(() => {
    updateControls();
    const viewport = viewportRef.current;
    if (!viewport) return;
    const onResize = () => updateControls();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [items.length, loading, showProjectPlaceholders, updateControls]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = viewport?.querySelector("[data-track]");
    // A single real project should appear once and remain still. Cloning it
    // creates the duplicate card users see when the showcase has one item.
    if (!viewport || !track || loading || isHackathonCarousel || (!items.length && !showProjectPlaceholders) || (name === "projects" && items.length < 2)) return;

    let frame;
    let previous = 0;
    const speed = 92; // pixels per second: steady, continuous showcase motion.
    const loopWidth = () => {
      const groups = track.querySelectorAll(":scope > .carousel-loop-group");
      return groups.length > 1 ? groups[1].offsetLeft : 0;
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView.current = entry.isIntersecting && entry.intersectionRatio > 0.08;
      previous = 0;
    }, { threshold: [0, 0.08, 0.25] });
    observer.observe(shellRef.current || viewport);
    const tick = (now) => {
      if (document.hidden || !inView.current) {
        previous = 0;
      } else if (previous && !paused.current && !pointer.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const elapsed = Math.min(now - previous, 40);
        viewport.scrollLeft += (speed * elapsed) / 1000;
        const boundary = loopWidth();
        if (boundary > 0 && viewport.scrollLeft >= boundary) {
          viewport.scrollLeft -= boundary;
        }
      }
      previous = now;
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [items, loading, showProjectPlaceholders, isHackathonCarousel, name]);

  const setDesktopHoverPause = (pausedValue) => {
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      paused.current = pausedValue;
    }
  };

  const goToSlide = useCallback((index) => {
    const viewport = viewportRef.current;
    const slides = viewport?.querySelectorAll(".hackathon-slide");
    if (!viewport || !slides?.length) return;
    const nextIndex = Math.max(0, Math.min(slides.length - 1, index));
    viewport.scrollTo({ left: slides[nextIndex].offsetLeft, behavior: "smooth" });
    activeIndexRef.current = nextIndex;
    setActiveIndex(nextIndex);
  }, []);

  const scroll = (direction) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    if (isHackathonCarousel) {
      goToSlide(activeIndex + direction);
      return;
    }
    viewport.scrollBy({ left: direction * viewport.clientWidth * 0.8, behavior: "smooth" });
  };

  const handleHackathonScroll = () => {
    const viewport = viewportRef.current;
    if (!viewport || !isHackathonCarousel) return;
    const slides = [...viewport.querySelectorAll(".hackathon-slide")];
    const nextIndex = slides.reduce((best, slide, index) =>
      Math.abs(slide.offsetLeft - viewport.scrollLeft) < Math.abs(slides[best].offsetLeft - viewport.scrollLeft) ? index : best, 0);
    activeIndexRef.current = nextIndex;
    setActiveIndex((current) => current === nextIndex ? current : nextIndex);
    updateControls();
  };

  useEffect(() => {
    if (!isHackathonCarousel) return;
    // Keep the canonical event order intact, but lead with the AI collaboration
    // whenever the homepage carousel initializes or its items are refreshed.
    const initialIndex = items.findIndex((item) => item.id === "make-anything-useful-with-ai");
    const startIndex = initialIndex >= 0 ? initialIndex : 0;
    activeIndexRef.current = startIndex;
    setActiveIndex(startIndex);
    const viewport = viewportRef.current;
    const slides = viewport?.querySelectorAll(".hackathon-slide");
    if (viewport && slides?.[startIndex]) viewport.scrollLeft = slides[startIndex].offsetLeft;
  }, [isHackathonCarousel, items.length]);

  useEffect(() => {
    if (!isHackathonCarousel || items.length < 2) return;
    const timer = window.setInterval(() => {
      const shell = shellRef.current;
      if (!shell || document.hidden || paused.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const bounds = shell.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;
      const nextIndex = (activeIndexRef.current + 1) % items.length;
      goToSlide(nextIndex);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [isHackathonCarousel, items.length, goToSlide]);

  const onPointerDown = (event) => {
    const viewport = viewportRef.current;
    // Never capture pointer input that began on a link or control: doing so
    // retargets the click to the carousel and makes nested links feel dead.
    if (event.target.closest("a, button, input, select, textarea, [role=button]")) return;
    if (!viewport || event.pointerType !== "mouse" || viewport.scrollWidth <= viewport.clientWidth || event.button !== 0) return;
    pointer.current = { x: event.clientX, scrollLeft: viewport.scrollLeft };
    suppressClick.current = false;
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add("is-dragging");
  };

  const onPointerMove = (event) => {
    const viewport = viewportRef.current;
    if (!viewport || !pointer.current) return;
    const distance = event.clientX - pointer.current.x;
    if (Math.abs(distance) > 5) suppressClick.current = true;
    viewport.scrollLeft = pointer.current.scrollLeft - distance;
  };

  const stopDragging = () => {
    const viewport = viewportRef.current;
    pointer.current = null;
    viewport?.classList.remove("is-dragging");
  };

  const onClickCapture = (event) => {
    if (!suppressClick.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick.current = false;
  };

  const kind = name.slice(0, -1);

  return (
    <div className={`carousel-shell ${name}-carousel`} ref={shellRef} data-carousel={name} data-state={loading ? "loading" : items.length ? "ready" : showProjectPlaceholders ? "coming-soon" : "empty"}>
      <div className="carousel-heading">
        <span>{name === "hackathons" ? "CHALLENGE BOARD" : "MEMBER WORK"}</span>
        <span className="carousel-hint">
          {name === "hackathons" ? "SWIPE OR USE ARROWS" : "A GALLERY IN THE MAKING"} <b>{name === "hackathons" ? "→" : "↗"}</b>
        </span>
      </div>
      <div className="carousel-controls" aria-label={`${name} cards`} hidden={controls.hidden}>
        <button type="button" data-direction="previous" aria-label={`Scroll ${name} left`} disabled={isHackathonCarousel ? activeIndex === 0 : controls.prev} onClick={() => scroll(-1)}>←</button>
        <button type="button" data-direction="next" aria-label={`Scroll ${name} right`} disabled={isHackathonCarousel ? activeIndex >= items.length - 1 : controls.next} onClick={() => scroll(1)}>→</button>
      </div>
      {/* Only this viewport's card track is animated. Heading and following section content remain in normal document flow. */}
      <div
        className={`carousel-viewport${isHackathonCarousel ? " hackathon-carousel-viewport" : ""}`}
        ref={viewportRef}
        data-viewport
        tabIndex={0}
        aria-label={name === "hackathons" ? "Hackathon showcase" : "Member project showcase"}
        aria-busy={loading}
        onMouseEnter={() => setDesktopHoverPause(true)}
        onMouseLeave={() => setDesktopHoverPause(false)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onLostPointerCapture={stopDragging}
        onClickCapture={onClickCapture}
        onScroll={isHackathonCarousel ? handleHackathonScroll : updateControls}
      >
        {isHackathonCarousel ? (
          <div className="carousel-track hackathon-slides-track" data-track={name} aria-live="polite">
            {items.map((item, index) => (
              <div className="hackathon-slide" key={item.id || item.href || index} aria-hidden={activeIndex !== index}>
                {renderCard(item)}
              </div>
            ))}
          </div>
        ) : (
        <div className="carousel-track" data-track={name} aria-live="off">
          <div className="carousel-loop-group">
            {(loading || showProjectPlaceholders) && Array.from({ length: 5 }, (_, index) => <Skeleton key={`first-${index}`} kind={kind} variant={index} />)}
            {!loading && items.map((item) => renderCard(item))}
            {!loading && items.length === 0 && !showProjectPlaceholders && emptyState}
          </div>
          {(items.length > 1 || (name !== "projects" && showProjectPlaceholders)) && !loading && (
            <div className="carousel-loop-group" aria-hidden="true">
              {showProjectPlaceholders && Array.from({ length: 5 }, (_, index) => <Skeleton key={`loop-${index}`} kind={kind} variant={index} />)}
              {items.map((item, index) => <div key={`loop-${item.id || item.href || index}`} className="carousel-loop-copy">{renderCard(item)}</div>)}
            </div>
          )}
        </div>
        )}
      </div>
      {isHackathonCarousel && items.length > 1 && (
        <nav className="hackathon-pagination" aria-label="Choose a hackathon slide">
          {items.map((item, index) => (
            <button
              key={item.id || item.href || index}
              type="button"
              className={activeIndex === index ? "is-active" : ""}
              aria-label={`Show ${item.title}`}
              aria-current={activeIndex === index ? "true" : undefined}
              onClick={() => goToSlide(index)}
            />
          ))}
        </nav>
      )}
    </div>
  );
}

export function HackathonCard({ item }) {
  const router = useRouter();
  const isBuildBeyond = item.id === "build-beyond";
  const isAiClubEvent = item.id === "make-anything-useful-with-ai";
  const prizes = isBuildBeyond ? (item.prizes || []) : [];
  return (
    <article
      className={`hackathon-feature-card${item.featured ? " is-featured" : ""}`}
      role="link"
      tabIndex={0}
      aria-label={`Open ${item.title} event details`}
      onClick={(event) => {
        if (event.target.closest("a, button")) return;
        router.push(item.href);
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          router.push(item.href);
        }
      }}
    >
      <div className="hackathon-feature-main">
        <p className="hackathon-feature-kicker"><span /> {item.category || "STJHC HACKATHON"}</p>
        {item.featured && <span className="hackathon-feature-badge">FEATURED</span>}
        {item.statusLabel && <span className={`hackathon-status-badge status-${item.statusKind || "neutral"}`}>{item.statusLabel}</span>}
        <Link className="hackathon-feature-title-link" href={item.href} draggable={false}>
          <h3>{item.title}</h3>
        </Link>
        {item.tagline && <p className="hackathon-feature-tagline">{item.tagline}</p>}
        <p className="hackathon-feature-description">{item.description}</p>
        <p className="hackathon-feature-meta">{item.meta}</p>
        <Link className="hackathon-feature-view-link" href={item.href}>
          VIEW EVENT DETAILS <b>↗</b>
        </Link>
      </div>
      <aside className="hackathon-feature-side">
        <span className="hackathon-feature-prize-label">{isBuildBeyond ? "BUILD BEYOND PRIZE POOL" : isAiClubEvent ? "AI CLUB COLLABORATION" : "EVENT STATUS"}</span>
        <strong>{isBuildBeyond ? (item.prizeTotal || "$30") : isAiClubEvent ? "AI × YOU" : (item.statusLabel || "DATES PENDING")}</strong>
        {isBuildBeyond && <div className="hackathon-feature-prize-tiers">{prizes.map(([amount, label]) => <div key={label}><b>{amount}</b><span>{label}</span></div>)}</div>}
        {(isBuildBeyond || isAiClubEvent) && <span className="hackathon-feature-prize-detail">{isBuildBeyond ? (item.prizeDetail || "Any available subscriptions · not cash") : "A joint challenge by both student clubs"}</span>}
        {!isBuildBeyond && !isAiClubEvent && item.prizeSummary && <span className="hackathon-feature-prize-detail">{item.prizeSummary}</span>}
        {isBuildBeyond ? (
          <div className="hackathon-feature-actions">
            <Link className="hackathon-feature-open" href="/hackathons/build-beyond#guidelines">
              READ GUIDELINES <b>↗</b>
            </Link>
            <Link className="hackathon-feature-open" href="/hackathons/build-beyond#register">
              REGISTRATION DETAILS <b>↗</b>
            </Link>
            <span className="hackathon-feature-registration-status">{item.actionLabel || "REGISTRATION CLOSED"}</span>
          </div>
        ) : (
          <div className="hackathon-feature-actions">
            <Link className="hackathon-feature-open" href={item.href}>VIEW EVENT BRIEF <b>↗</b></Link>
            {isAiClubEvent && <Link className="hackathon-feature-open" href={item.href + "#guidelines"}>READ GUIDELINES <b>↗</b></Link>}
            <Link className="hackathon-feature-open" href={item.href + "#register"}>REGISTRATION DETAILS <b>↗</b></Link>
            <span className="hackathon-feature-registration-status">{item.actionLabel || "SUBMISSIONS CLOSED"}</span>
          </div>
        )}
      </aside>
      <span className="hackathon-feature-index" aria-hidden="true">{isBuildBeyond ? "01 / FEATURED HACKATHON" : isAiClubEvent ? "02 / AI CLUB COLLABORATION" : "STJHC / MANAGED HACKATHON"}</span>
    </article>
  );
}

export function ProjectCard({ item }) {
  const router = useRouter();
  const openProject = () => {
    if (item.external) {
      window.open(item.href, "_blank", "noopener,noreferrer");
    } else {
      router.push(item.href);
    }
  };
  const repositoryUrl = (() => {
    const value = item.githubUrl || item.github_url;
    if (!value) return null;
    try {
      const url = new URL(value);
      return ["github.com", "www.github.com"].includes(url.hostname.toLowerCase()) && ["http:", "https:"].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  })();

  return (
    <article
      className="carousel-card project-card"
      role="link"
      tabIndex={0}
      aria-label={item.external ? "Open " + item.title + " in a new tab" : "Open project details for " + item.title}
      onClick={(event) => {
        if (event.target.closest("a, button")) return;
        openProject();
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openProject();
        }
      }}
    >
      <Link
        className="project-card-main"
        href={item.href}
        target={item.external ? "_blank" : undefined}
        rel={item.external ? "noopener noreferrer" : undefined}
        aria-label={item.external ? "Open " + item.title + " in a new tab" : "Open project details for " + item.title}
        draggable={false}
      >
        <div className="project-card-image">
          <img src={item.image || "https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=760&q=78"} alt={item.imageAlt || ""} loading="lazy" />
          <span>{item.imageLabel}</span>
        </div>
        <div className="project-card-copy">
          <p className="project-category">{item.category}</p>
          <h3>{item.title}</h3>
          {item.author && <p className="project-author">BY {item.author}</p>}
          <p className="card-description">{item.description}</p>
          <ul className="tech-list" aria-label="Technologies used">
            {(item.technologies || []).map((tag) => <li key={tag}>{tag}</li>)}
          </ul>
          <span className="project-details">{item.external ? "Open project" : "Project details"} <b>↗</b></span>
        </div>
      </Link>
      {repositoryUrl && (
        <a
          className="project-github-link"
          href={repositoryUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${item.title} GitHub repository in a new tab`}
          title="View GitHub repository"
          onClick={(event) => event.stopPropagation()}
          onPointerDown={(event) => event.stopPropagation()}
          draggable={false}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path fill="currentColor" d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.53v-2.08c-3.1.67-3.76-1.32-3.76-1.32-.5-1.28-1.24-1.62-1.24-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15.99 1.7 2.6 1.21 3.23.93.1-.72.39-1.21.7-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.11-1.44 3.05-1.14 3.05-1.14.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.29-2.61 5.23-5.1 5.51.4.35.75 1.03.75 2.08V22c0 .29.2.64.76.53A11.1 11.1 0 0 0 12 .9Z" />
          </svg>
        </a>
      )}
    </article>
  );
}
