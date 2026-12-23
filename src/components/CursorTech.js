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
    const maxPoints = 46;
    const railOffsets = [-20, -14, -9, -4, 1, 6, 12, 18];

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
      const steps = Math.max(1, Math.ceil(distance / 5));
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
      if (points.length > 3) {
        for (let rail = 0; rail < railOffsets.length; rail++) {
          const offset = railOffsets[rail];
          const pathPoints = points.map((point, index) => {
            const before = points[Math.max(0, index - 1)];
            const after = points[Math.min(points.length - 1, index + 1)];
            const dx = after.x - before.x;
            const dy = after.y - before.y;
            const length = Math.hypot(dx, dy) || 1;
            return {
              x: point.x - (dy / length) * offset,
              y: point.y + (dx / length) * offset,
              age: point.age,
            };
          });

          const central = rail === 3 || rail === 4;
          context.strokeStyle = central
            ? "rgba(243, 111, 67, 0.92)"
            : rail % 2 === 0
              ? "rgba(126, 158, 137, 0.68)"
              : "rgba(243, 111, 67, 0.58)";
          context.lineWidth = central ? 2.4 : 1.65;
          context.lineCap = "round";
          context.lineJoin = "round";
          context.beginPath();
          context.moveTo(pathPoints[0].x, pathPoints[0].y);
          for (let i = 1; i < pathPoints.length - 1; i++) {
            const current = pathPoints[i];
            const next = pathPoints[i + 1];
            const midX = (current.x + next.x) / 2;
            const midY = (current.y + next.y) / 2;
            context.quadraticCurveTo(current.x, current.y, midX, midY);
          }
          const tail = pathPoints[pathPoints.length - 1];
          context.lineTo(tail.x, tail.y);
          context.stroke();
        }

        // Short curved bridges make the parallel strands read as one overlapping structure.
        for (let i = 5; i < points.length - 3; i += 7) {
          const point = points[i];
          const before = points[i - 1];
          const dx = point.x - before.x;
          const dy = point.y - before.y;
          const length = Math.hypot(dx, dy) || 1;
          const nx = -dy / length;
          const ny = dx / length;
          const alpha = Math.max(0, (1 - i / points.length) * (1 - point.age / 54));
          context.strokeStyle = `rgba(243, 111, 67, ${alpha * 0.8})`;
          context.lineWidth = 1.25;
          context.beginPath();
          context.moveTo(point.x + nx * railOffsets[0], point.y + ny * railOffsets[0]);
          context.quadraticCurveTo(point.x + dx * 0.7, point.y + dy * 0.7, point.x + nx * railOffsets[railOffsets.length - 1], point.y + ny * railOffsets[railOffsets.length - 1]);
          context.stroke();
        }
      }

      for (let i = points.length - 1; i >= 0; i--) {
        points[i].age += 1;
        if (points[i].age > 54) points.splice(i, 1);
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
