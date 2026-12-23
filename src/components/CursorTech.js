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
    const maxPoints = 190;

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
      const steps = Math.max(1, Math.ceil(distance / 4));
      for (let i = steps; i >= 1; i--) {
        const t = i / steps;
        points.unshift({ x: lastSample.x + dx * t, y: lastSample.y + dy * t, age: 0 });
      }
      lastSample = next;
      if (points.length > maxPoints) points.length = maxPoints;
    };

    const leave = () => { lastSample = null; };

    const drawSmoothPath = (pathPoints) => {
      if (pathPoints.length < 3) return;
      context.beginPath();
      context.moveTo(pathPoints[0].x, pathPoints[0].y);
      for (let i = 1; i < pathPoints.length - 1; i++) {
        const p = pathPoints[i];
        const n = pathPoints[i + 1];
        context.quadraticCurveTo(p.x, p.y, (p.x + n.x) / 2, (p.y + n.y) / 2);
      }
      const end = pathPoints[pathPoints.length - 1];
      context.lineTo(end.x, end.y);
      context.stroke();
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      if (points.length > 3) {
        const trail = points.map((p) => ({ x: p.x, y: p.y, age: p.age }));

        // A single fine central line, with separate fine branches growing away from it.
        for (let i = trail.length - 1; i > 1; i--) {
          const p = trail[i];
          const n = trail[i - 1];
          const fade = Math.max(0, 1 - i / trail.length) * Math.max(0, 1 - p.age / 150);
          context.strokeStyle = i % 9 === 0
            ? `rgba(126, 158, 137, ${fade * 0.9})`
            : `rgba(243, 111, 67, ${fade * 0.92})`;
          context.lineWidth = 1.15;
          context.lineCap = "round";
          context.lineJoin = "round";
          context.beginPath();
          context.moveTo(p.x, p.y);
          context.lineTo(n.x, n.y);
          context.stroke();

          // Branches split off at intervals, each as its own thin line (never a filled ribbon).
          if (i > 12 && i % 13 === 0) {
            const before = trail[Math.min(trail.length - 1, i + 2)];
            const after = trail[Math.max(0, i - 2)];
            const dx = after.x - before.x;
            const dy = after.y - before.y;
            const length = Math.hypot(dx, dy) || 1;
            const side = (Math.floor(i / 13) % 2 === 0 ? 1 : -1);
            const nx = (-dy / length) * side;
            const ny = (dx / length) * side;
            const branchLength = 24 + (i % 5) * 13;
            const branch = [
              { x: p.x, y: p.y },
              { x: p.x + nx * branchLength * 0.45 + dx / length * 9, y: p.y + ny * branchLength * 0.45 + dy / length * 9 },
              { x: p.x + nx * branchLength + dx / length * 18, y: p.y + ny * branchLength + dy / length * 18 },
            ];
            context.strokeStyle = `rgba(126, 158, 137, ${fade * 0.82})`;
            context.lineWidth = 0.95;
            drawSmoothPath(branch);

            // A few branches split once more for a delicate circuit-like network.
            if (i % 26 === 0) {
              const tip = branch[2];
              const fork = [
                tip,
                { x: tip.x + nx * 13 + dx / length * 8, y: tip.y + ny * 13 + dy / length * 8 },
                { x: tip.x + nx * 24 + dx / length * 16, y: tip.y + ny * 24 + dy / length * 16 },
              ];
              context.strokeStyle = `rgba(243, 111, 67, ${fade * 0.72})`;
              context.lineWidth = 0.9;
              drawSmoothPath(fork);
            }
          }
        }
      }

      for (let i = points.length - 1; i >= 0; i--) {
        points[i].age += 1;
        if (points[i].age > 150) points.splice(i, 1);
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
