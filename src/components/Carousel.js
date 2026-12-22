"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

function Skeleton({ kind }) {
  return (
    <div className={`carousel-skeleton ${kind}-skeleton`} aria-hidden="true">
      <div className="skeleton-media" />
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
  const [controls, setControls] = useState({ hidden: true, prev: true, next: true });
  const [paused, setPaused] = useState(false);
  const [interacted, setInteracted] = useState(false);
  const kind = name.slice(0, -1);
  const showSkeleton = loading || items.length === 0;

  const updateControls = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const canScroll = items.length > 0 && viewport.scrollWidth > viewport.clientWidth + 2;
    setControls({
      hidden: !canScroll,
      prev: viewport.scrollLeft <= 2,
      next: viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 2,
    });
  }, [items.length]);

  useEffect(() => {
    updateControls();
    const viewport = viewportRef.current;
    if (!viewport) return;
    const onResize = () => updateControls();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [items.length, loading, updateControls]);

  const scroll = (direction) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    viewport.scrollBy({ left: direction * viewport.clientWidth * 0.8, behavior: "smooth" });
  };

  // Slide automatically, but stop forever once the user touches it.
  useEffect(() => {
    if (showSkeleton || interacted || paused) return;
    const viewport = viewportRef.current;
    if (!viewport) return;
    const timer = window.setInterval(() => {
      const max = viewport.scrollWidth - viewport.clientWidth;
      if (max <= 2) return;
      const step = viewport.clientWidth * 0.8;
      let next = viewport.scrollLeft + step;
      if (next >= max - 2) next = 0;
      viewport.scrollTo({ left: next, behavior: "smooth" });
    }, 3500);
    return () => window.clearInterval(timer);
  }, [showSkeleton, interacted, paused]);

  const onPointerDown = (event) => {
    const viewport = viewportRef.current;
    if (!viewport || viewport.scrollWidth <= viewport.clientWidth || event.button !== 0) return;
    setInteracted(true);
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

  return (
    <div
      className={`carousel-shell ${name}-carousel`}
      ref={shellRef}
      data-carousel={name}
      data-state={showSkeleton ? "loading" : "ready"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setInteracted(true)}
    >
      <div className="carousel-heading">
        <span>{name === "hackathons" ? "CHALLENGE BOARD" : "MEMBER WORK"}</span>
        <span className="carousel-hint">
          {name === "hackathons" ? "DRAG OR SCROLL" : "A GALLERY IN THE MAKING"} <b>{name === "hackathons" ? "→" : "↗"}</b>
        </span>
      </div>
      <div className="carousel-controls" aria-label={`${name} cards`} hidden={controls.hidden}>
        <button type="button" data-direction="previous" aria-label={`Scroll ${name} left`} disabled={controls.prev} onClick={() => { setInteracted(true); scroll(-1); }}>←</button>
        <button type="button" data-direction="next" aria-label={`Scroll ${name} right`} disabled={controls.next} onClick={() => { setInteracted(true); scroll(1); }}>→</button>
      </div>
      <div
        className="carousel-viewport"
        ref={viewportRef}
        data-viewport
        tabIndex={0}
        aria-label={name === "hackathons" ? "Hackathon showcase" : "Member project showcase"}
        aria-busy={loading}
        onScroll={updateControls}
        onWheel={() => setInteracted(true)}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") setInteracted(true);
        }}
        onDragStart={(event) => event.preventDefault()}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onClickCapture={onClickCapture}
      >
        <div className="carousel-track" data-track={name} aria-live="polite">
          {showSkeleton
            ? Array.from({ length: 5 }, (_, index) => <Skeleton key={index} kind={kind} />)
            : items.map((item) => renderCard(item))}
        </div>
      </div>
    </div>
  );
}

export function HackathonCard({ item }) {
  return (
    <Link className="carousel-card hackathon-card" href={item.href} draggable={false}>
      <div className="hack-card-visual">
        <img src={item.image || "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=760&q=78"} alt={item.imageAlt || ""} loading="lazy" />
        <div className="hack-card-overlay">
          <span className="hack-card-theme">{item.theme}</span>
          <h3 className="hack-card-title">{item.title}</h3>
        </div>
        <span className="hack-card-tag">{item.category}</span>
      </div>
      <div className="hack-card-copy">
        <p className="card-description">{item.description}</p>
        <div className="hack-card-footer">
          <span className="card-details">Start now <b>→</b></span>
          <span className="hack-card-badge">{item.meta}</span>
        </div>
      </div>
    </Link>
  );
}

export function ProjectCard({ item }) {
  return (
    <Link className="carousel-card project-card" href={item.href} draggable={false}>
      <div className="project-card-image">
        <img src={item.image || "https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=760&q=78"} alt={item.imageAlt || ""} loading="lazy" />
        <span>{item.imageLabel}</span>
      </div>
      <div className="project-card-copy">
        <p className="project-category">{item.category}</p>
        <h3>{item.title}</h3>
        <p className="card-description">{item.description}</p>
        <ul className="tech-list" aria-label="Technologies used">
          {(item.technologies || []).map((tag) => <li key={tag}>{tag}</li>)}
        </ul>
        <span className="project-details">Project details <b>↗</b></span>
      </div>
    </Link>
  );
}
