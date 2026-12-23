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
    const maxPoints = 260;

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
      const next = { x: event.clientX, y: event.clientY };
      if (!lastSample) { points.unshift(next); lastSample = next; return; }
      const dx = next.x - lastSample.x;
      const dy = next.y - lastSample.y;
      const distance = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.ceil(distance / 4));
      for (let i = steps; i >= 1; i--) {
        const t = i / steps;
        points.unshift({ x: lastSample.x + dx * t, y: lastSample.y + dy * t, });
      }
      lastSample = next;
      if (points.length > maxPoints) points.length = maxPoints;
    };

    const leave = () => { lastSample = null; };

    const drawSmoothPath = (pathPoints, alpha, color, lineWidth) => {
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
      context.strokeStyle = color.replace('ALPHA', String(alpha));
      context.lineWidth = lineWidth;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.stroke();
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      if (points.length > 3) {
        const trail = points.map((p) => ({ x: p.x, y: p.y }));
        const mainPath = trail.slice().reverse();

        // One continuous, hairline trail. Its tail fades by distance, without chasing the head.
        for (let i = 1; i < mainPath.length; i++) {
          const p = mainPath[i - 1];
          const n = mainPath[i];
          const fade = Math.max(0, 1 - i / mainPath.length);
          context.strokeStyle = `rgba(243, 111, 67, ${fade * 0.88})`;
          context.lineWidth = 1.05;
          context.lineCap = "round";
          context.beginPath();
          context.moveTo(p.x, p.y);
          context.lineTo(n.x, n.y);
          context.stroke();
        }

        // Short, finer strokes sit along the same route as the main line.
        for (let i = 18; i < mainPath.length - 8; i += 17) {
          const a = mainPath[i - 2];
          const b = mainPath[i + 2];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const length = Math.hypot(dx, dy) || 1;
          const nx = -dy / length;
          const ny = dx / length;
          const side = (Math.floor(i / 17) % 2 === 0) ? 1 : -1;
          const offset = 3 + (i % 4);
          const strokeLength = 10 + (i % 5) * 3;
          const p = mainPath[i];
          const q = mainPath[Math.min(mainPath.length - 1, i + 5)];
          const tx = (q.x - p.x) / (Math.hypot(q.x - p.x, q.y - p.y) || 1);
          const ty = (q.y - p.y) / (Math.hypot(q.x - p.x, q.y - p.y) || 1);
          const fade = Math.max(0, 1 - i / mainPath.length);
          context.beginPath();
          context.moveTo(p.x + nx * offset * side, p.y + ny * offset * side);
          context.lineTo(p.x + nx * offset * side + tx * strokeLength, p.y + ny * offset * side + ty * strokeLength);
          context.strokeStyle = `rgba(126, 158, 137, ${fade * 0.72})`;
          context.lineWidth = 0.8;
          context.lineCap = "round";
          context.stroke();
        }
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
