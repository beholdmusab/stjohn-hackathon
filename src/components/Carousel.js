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
  const [controls, setControls] = useState({ hidden: true, prev: true, next: true });
  const showProjectPlaceholders = name === "projects" && !loading && items.length === 0;

  const updateControls = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const hasCards = items.length > 0 || showProjectPlaceholders;
    const canScroll = hasCards && viewport.scrollWidth > viewport.clientWidth + 2;
    setControls({
      hidden: !canScroll,
      prev: viewport.scrollLeft <= 2,
      next: viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 2,
    });
  }, [items.length, showProjectPlaceholders]);

  useEffect(() => {
    updateControls();
    const viewport = viewportRef.current;
    if (!viewport) return;
    const onResize = () => updateControls();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [items.length, loading, showProjectPlaceholders, updateControls]);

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
          {name === "hackathons" ? "DRAG OR SCROLL" : "A GALLERY IN THE MAKING"} <b>{name === "hackathons" ? "→" : "↗"}</b>
        </span>
      </div>
      <div className="carousel-controls" aria-label={`${name} cards`} hidden={controls.hidden}>
        <button type="button" data-direction="previous" aria-label={`Scroll ${name} left`} disabled={controls.prev} onClick={() => scroll(-1)}>←</button>
        <button type="button" data-direction="next" aria-label={`Scroll ${name} right`} disabled={controls.next} onClick={() => scroll(1)}>→</button>
      </div>
      <div
        className="carousel-viewport"
        ref={viewportRef}
        data-viewport
        tabIndex={0}
        aria-label={name === "hackathons" ? "Hackathon showcase" : "Member project showcase"}
        aria-busy={loading}
        onScroll={updateControls}
        onDragStart={(event) => event.preventDefault()}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onClickCapture={onClickCapture}
      >
        <div className="carousel-track" data-track={name} aria-live="polite">
          {(loading || showProjectPlaceholders) && Array.from({ length: 5 }, (_, index) => <Skeleton key={index} kind={kind} variant={index} />)}
          {!loading && items.map((item) => renderCard(item))}
          {!loading && items.length === 0 && !showProjectPlaceholders && emptyState}
        </div>
        {showProjectPlaceholders && <p className="sr-only">Project showcase placeholders. Member projects will appear here when they are published.</p>}
      </div>
    </div>
  );
}

export function HackathonCard({ item }) {
  return (
    <Link className="carousel-card hackathon-card" href={item.href} draggable={false}>
      <div className="hack-card-visual">
        <img src={item.image || "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=760&q=78"} alt={item.imageAlt || ""} loading="lazy" />
        <span>{item.category}</span>
      </div>
      <div className="hack-card-copy">
        <p>{item.theme}</p>
        <h3>{item.title}</h3>
        <p className="card-description">{item.description}</p>
        <p className="hackathon-meta">{item.meta}</p>
        <span className="card-details">Explore challenge <b>↗</b></span>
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
