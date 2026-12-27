"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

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
  const showProjectPlaceholders = name === "projects" && !loading && items.length === 0;

  const updateControls = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const hasCards = items.length > 0 || showProjectPlaceholders;
    const canScroll = hasCards && viewport.scrollWidth > viewport.clientWidth + 2;
    setControls({ hidden: !canScroll, prev: false, next: false });
  }, [items.length, showProjectPlaceholders]);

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
    if (!viewport || !track || loading || (!items.length && !showProjectPlaceholders) || (items.length === 1 && !showProjectPlaceholders)) return;

    let frame;
    let previous = 0;
    const speed = 92; // pixels per second: faster, continuous showcase motion.
    const loopWidth = () => name === "projects"
      ? Math.max(0, track.scrollWidth - viewport.clientWidth)
      : track.scrollWidth / 2;
    const resumeAfterTabSwitch = () => {
      previous = 0;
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
          viewport.scrollLeft = name === "projects" ? 0 : viewport.scrollLeft - boundary;
        }
      }
      previous = now;
      frame = window.requestAnimationFrame(tick);
    };
    document.addEventListener("visibilitychange", resumeAfterTabSwitch);
    window.addEventListener("focus", resumeAfterTabSwitch);
    frame = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", resumeAfterTabSwitch);
      window.removeEventListener("focus", resumeAfterTabSwitch);
      observer.disconnect();
    };
  }, [items, loading, showProjectPlaceholders]);

  const scroll = (direction) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    viewport.scrollBy({ left: direction * viewport.clientWidth * 0.8, behavior: "smooth" });
  };

  const onPointerDown = (event) => {
    const viewport = viewportRef.current;
    if (!viewport || viewport.scrollWidth <= viewport.clientWidth || event.button !== 0) return;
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
          {name === "hackathons" ? "AUTO-SCROLLING" : "A GALLERY IN THE MAKING"} <b>{name === "hackathons" ? "→" : "↗"}</b>
        </span>
      </div>
      <div className="carousel-controls" aria-label={`${name} cards`} hidden={controls.hidden}>
        <button type="button" data-direction="previous" aria-label={`Scroll ${name} left`} disabled={controls.prev} onClick={() => scroll(-1)}>←</button>
        <button type="button" data-direction="next" aria-label={`Scroll ${name} right`} disabled={controls.next} onClick={() => scroll(1)}>→</button>
      </div>
      {/* Only this viewport's card track is animated. Heading and following section content remain in normal document flow. */}
      <div
        className="carousel-viewport"
        ref={viewportRef}
        data-viewport
        tabIndex={0}
        aria-label={name === "hackathons" ? "Hackathon showcase" : "Member project showcase"}
        aria-busy={loading}
        onFocus={() => { paused.current = true; }}
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) paused.current = false; }}
        onScroll={updateControls}
      >
        <div className="carousel-track" data-track={name} aria-live="off">
          <div className="carousel-loop-group" onMouseEnter={() => { paused.current = true; }} onMouseLeave={() => { paused.current = false; }}>
            {(loading || showProjectPlaceholders) && Array.from({ length: 5 }, (_, index) => <Skeleton key={`first-${index}`} kind={kind} variant={index} />)}
            {!loading && items.map((item) => renderCard(item))}
            {!loading && items.length === 0 && !showProjectPlaceholders && emptyState}
          </div>
          {name !== "projects" && (items.length > 1 || showProjectPlaceholders) && !loading && (
            <div className="carousel-loop-group" aria-hidden="true" onMouseEnter={() => { paused.current = true; }} onMouseLeave={() => { paused.current = false; }}>
              {showProjectPlaceholders && Array.from({ length: 5 }, (_, index) => <Skeleton key={`loop-${index}`} kind={kind} variant={index} />)}
              {items.map((item, index) => <div key={`loop-${item.id || item.href || index}`} className="carousel-loop-copy">{renderCard(item)}</div>)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function HackathonCard({ item }) {
  return (
    <Link className="hackathon-feature-card" href="/hackathons/make-anything-useful" aria-label="Open Make Anything Useful with AI hackathon guidelines and details" draggable={false}>
      <div className="hackathon-feature-main">
        <p className="hackathon-feature-kicker"><span /> {item.category || "STJHC HACKATHON"}</p>
        <h3>{item.title}</h3>
        <p className="hackathon-feature-description">{item.description}</p>
        <p className="hackathon-feature-meta">{item.meta}</p>
      </div>
      <div className="hackathon-feature-side">
        <span className="hackathon-feature-prize-label">PRIZES</span>
        <strong>$30</strong>
        <span className="hackathon-feature-prize-detail">WORTH OF AI-TOOL PRIZES</span>
        <span className="hackathon-feature-open">READ THE BRIEF <b>↗</b></span>
      </div>
      <span className="hackathon-feature-index" aria-hidden="true">01 / OPEN CHALLENGE</span>
    </Link>
  );
}

export function ProjectCard({ item }) {
  return (
    <Link
      className="carousel-card project-card"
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
  );
}
