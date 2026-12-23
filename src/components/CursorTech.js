"use client";

import { useEffect } from "react";

export default function CursorTech() {
  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) return;

    const root = document.documentElement;
    let targetX = -500;
    let targetY = -500;
    let trailX = targetX;
    let trailY = targetY;
    let frame = 0;

    const move = (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      root.style.setProperty("--cursor-x", `${targetX}px`);
      root.style.setProperty("--cursor-y", `${targetY}px`);
      root.classList.add("has-tech-cursor");
      const interactive = event.target instanceof Element && event.target.closest("a, button, [role='button'], input, textarea, select, summary, label");
      root.classList.toggle("cursor-over-interactive", Boolean(interactive));
    };

    const leave = () => {
      root.classList.remove("has-tech-cursor", "cursor-over-interactive");
    };

    const animate = () => {
      trailX += (targetX - trailX) * 0.12;
      trailY += (targetY - trailY) * 0.12;
      root.style.setProperty("--cursor-trail-x", `${trailX}px`);
      root.style.setProperty("--cursor-trail-y", `${trailY}px`);
      frame = window.requestAnimationFrame(animate);
    };

    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", (event) => { if (!event.relatedTarget) leave(); });
    frame = window.requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("pointermove", move);
      window.cancelAnimationFrame(frame);
      root.classList.remove("has-tech-cursor", "cursor-over-interactive");
      root.style.removeProperty("--cursor-x");
      root.style.removeProperty("--cursor-y");
      root.style.removeProperty("--cursor-trail-x");
      root.style.removeProperty("--cursor-trail-y");
    };
  }, []);

  return (
    <>
      <div className="tech-cursor-aura" aria-hidden="true" />
      <div className="tech-cursor-reticle" aria-hidden="true" />
    </>
  );
}
