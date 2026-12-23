"use client";

import { useEffect, useRef } from "react";

export default function CursorTech() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let active = false;
    let frame = 0;
    let lastSample = null;
    const points = [];
    const maxPoints = 34;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const move = (event) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      const next = { x: event.clientX, y: event.clientY, age: 0 };
      active = true;
      if (!lastSample) { points.unshift(next); lastSample = next; return; }
      const dx = next.x - lastSample.x;
      const dy = next.y - lastSample.y;
      const distance = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.ceil(distance / 7));
      for (let i = steps; i >= 1; i--) {
        const t = i / steps;
        points.unshift({ x: lastSample.x + dx * t, y: lastSample.y + dy * t, age: 0 });
      }
      lastSample = next;
      if (points.length > maxPoints) points.length = maxPoints;
    };

    const leave = () => { active = false; lastSample = null; };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      if (points.length > 1) {
        // Draw a crisp, segmented trace: alternating straight runs and right-angle joints.
        for (let i = points.length - 1; i > 0; i--) {
          const a = points[i];
          const b = points[i - 1];
          const fade = 1 - i / points.length;
          const alpha = Math.max(0, fade * (1 - a.age / 46) * 0.82);
          context.strokeStyle = i % 4 === 0 ? `rgba(104, 143, 119, ${alpha})` : `rgba(243, 111, 67, ${alpha})`;
          context.lineWidth = i < 5 ? 2 : 1.25;
          context.beginPath();
          context.moveTo(a.x, a.y);
          if (i % 2 === 0) {
            context.lineTo(b.x, a.y);
          } else {
            context.lineTo(a.x, b.y);
          }
          context.lineTo(b.x, b.y);
          context.stroke();

          if (i % 5 === 0 && i < points.length - 2) {
            context.fillStyle = `rgba(243, 111, 67, ${alpha})`;
            context.fillRect(a.x - 2, a.y - 2, 4, 4);
          }
        }
        const head = points[0];
        context.save();
        context.translate(head.x, head.y);
        context.rotate(Math.PI / 4);
        context.strokeStyle = "#f36f43";
        context.lineWidth = 1.5;
        context.strokeRect(-5, -5, 10, 10);
        context.fillStyle = "#f36f43";
        context.fillRect(-1.5, -1.5, 3, 3);
        context.restore();
      }
      for (let i = points.length - 1; i >= 0; i--) {
        points[i].age += 1;
        if (points[i].age > 46) points.splice(i, 1);
      }
      frame = window.requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", leave);
    document.addEventListener("mouseleave", leave);
    frame = window.requestAnimationFrame(draw);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", leave);
      document.removeEventListener("mouseleave", leave);
      window.cancelAnimationFrame(frame);
      context.clearRect(0, 0, width, height);
    };
  }, []);

  return <canvas ref={canvasRef} className="tech-cursor-canvas" aria-hidden="true" />;
}
