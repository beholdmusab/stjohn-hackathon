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
    let frame = 0;
    let lastSample = null;
    const points = [];
    const maxPoints = 38;
    const railOffsets = [-9, -5, -1, 3, 7, 11];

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
      if (!lastSample) { points.unshift(next); lastSample = next; return; }
      const dx = next.x - lastSample.x;
      const dy = next.y - lastSample.y;
      const distance = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.ceil(distance / 8));
      for (let i = steps; i >= 1; i--) {
        const t = i / steps;
        points.unshift({ x: lastSample.x + dx * t, y: lastSample.y + dy * t, age: 0 });
      }
      lastSample = next;
      if (points.length > maxPoints) points.length = maxPoints;
    };

    const leave = () => { lastSample = null; };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      if (points.length > 2) {
        // A bundle of fine parallel traces, joined by short cross-links like a tiny circuit.
        for (let rail = 0; rail < railOffsets.length; rail++) {
          for (let i = points.length - 1; i > 0; i--) {
            const a = points[i];
            const b = points[i - 1];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const length = Math.hypot(dx, dy) || 1;
            const nx = -dy / length;
            const ny = dx / length;
            const offset = railOffsets[rail];
            const ax = a.x + nx * offset;
            const ay = a.y + ny * offset;
            const bx = b.x + nx * offset;
            const by = b.y + ny * offset;
            const fade = Math.max(0, 1 - i / points.length) * (1 - a.age / 48);
            const alpha = Math.max(0, fade * (rail === 2 || rail === 3 ? 0.8 : 0.48));
            context.strokeStyle = rail === 2 || rail === 3
              ? `rgba(243, 111, 67, ${alpha})`
              : `rgba(126, 158, 137, ${alpha})`;
            context.lineWidth = rail === 2 || rail === 3 ? 1.45 : 1;
            context.beginPath();
            context.moveTo(ax, ay);
            if (i % 2 === 0) context.lineTo(bx, ay);
            else context.lineTo(ax, by);
            context.lineTo(bx, by);
            context.stroke();
          }
        }

        // Small crossbars bind the rails into one technical shape instead of separate trails.
        for (let i = 3; i < points.length - 2; i += 5) {
          const a = points[i];
          const b = points[i - 1];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const length = Math.hypot(dx, dy) || 1;
          const nx = -dy / length;
          const ny = dx / length;
          const alpha = Math.max(0, (1 - i / points.length) * (1 - a.age / 48) * 0.65);
          context.strokeStyle = `rgba(243, 111, 67, ${alpha})`;
          context.lineWidth = 1;
          context.beginPath();
          context.moveTo(a.x + nx * railOffsets[0], a.y + ny * railOffsets[0]);
          context.lineTo(a.x + nx * railOffsets[railOffsets.length - 1], a.y + ny * railOffsets[railOffsets.length - 1]);
          context.stroke();
          context.fillStyle = `rgba(243, 111, 67, ${alpha})`;
          context.fillRect(a.x - 1.5, a.y - 1.5, 3, 3);
        }
      }
      for (let i = points.length - 1; i >= 0; i--) {
        points[i].age += 1;
        if (points[i].age > 48) points.splice(i, 1);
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
