"use client";

import { useEffect, useRef } from "react";

export default function CursorTech() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) return;

    const LIFE = 760;
    const SAMPLE_DISTANCE = 9;
    const NODE_DISTANCE = 105;
    const BRANCH_DISTANCE = 155;
    const points = [];
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let frame = 0;
    let lastNodeAt = 0;
    let distanceSinceBranch = 0;
    let lastPointer = null;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const addPoint = (x, y, time) => {
      const previous = points[points.length - 1];
      if (!previous) {
        points.push({ x, y, time, node: false, branch: false });
        lastNodeAt = 0;
        distanceSinceBranch = 0;
        return;
      }
      const dx = x - previous.x;
      const dy = y - previous.y;
      const distance = Math.hypot(dx, dy);
      if (distance < SAMPLE_DISTANCE) return;
      const steps = Math.ceil(distance / SAMPLE_DISTANCE);
      for (let step = 1; step <= steps; step++) {
        const t = step / steps;
        const px = previous.x + dx * t;
        const py = previous.y + dy * t;
        const segmentDistance = distance / steps;
        distanceSinceBranch += segmentDistance;
        const node = points.length > 0 && (points[points.length - 1].distanceFromNode || 0) + segmentDistance >= NODE_DISTANCE;
        const branch = distanceSinceBranch >= BRANCH_DISTANCE;
        points.push({ x: px, y: py, time, node, branch, distanceFromNode: node ? 0 : (points[points.length - 1].distanceFromNode || 0) + segmentDistance });
        if (node) lastNodeAt = points.length - 1;
        if (branch) distanceSinceBranch = 0;
      }
      if (points.length > 260) points.splice(0, points.length - 260);
    };

    const move = (event) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      const now = performance.now();
      addPoint(event.clientX, event.clientY, now);
      lastPointer = { x: event.clientX, y: event.clientY };
      if (!frame) frame = window.requestAnimationFrame(draw);
    };

    const draw = () => {
      frame = 0;
      ctx.clearRect(0, 0, width, height);
      const now = performance.now();
      while (points.length && now - points[0].time > LIFE) points.shift();
      if (points.length < 2) return;

      // Each segment is aged by its own timestamp: the tail disappears first,
      // while the newest section stays visible as the pointer keeps moving.
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        const age = Math.max(0, now - b.time);
        const life = Math.max(0, 1 - age / LIFE);
        const alpha = Math.pow(life, 1.35) * 0.92;
        if (alpha <= 0.008) continue;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = `rgba(243, 111, 67, ${alpha})`;
        ctx.lineWidth = 1.15;
        ctx.lineCap = "square";
        ctx.stroke();

        if (b.node) {
          ctx.fillStyle = `rgba(255, 232, 215, ${alpha})`;
          ctx.fillRect(Math.round(b.x - 2), Math.round(b.y - 2), 4, 4);
        }
      }

      // Sparse branches: one curved offshoot every ~155px of cursor travel.
      // They emerge behind the head and inherit the age/fade of their anchor.
      for (let i = 10; i < points.length - 5; i++) {
        const anchor = points[i];
        if (!anchor.branch) continue;
        const before = points[Math.max(0, i - 5)];
        const after = points[Math.min(points.length - 1, i + 5)];
        const dx = after.x - before.x;
        const dy = after.y - before.y;
        const length = Math.hypot(dx, dy) || 1;
        const tx = dx / length;
        const ty = dy / length;
        const side = (Math.floor(i / 18) % 2 === 0) ? 1 : -1;
        const nx = -ty * side;
        const ny = tx * side;
        const age = Math.max(0, now - anchor.time);
        const life = Math.max(0, 1 - age / LIFE);
        const grow = Math.min(1, Math.max(0, age / 150));
        if (grow <= 0 || life <= 0.01) continue;
        const reach = 34 * grow;
        const end = { x: anchor.x + nx * reach + tx * reach * 0.24, y: anchor.y + ny * reach + ty * reach * 0.24 };
        const control = { x: anchor.x + nx * reach * 0.7 + tx * reach * 0.15, y: anchor.y + ny * reach * 0.7 + ty * reach * 0.15 };
        ctx.beginPath();
        ctx.moveTo(anchor.x, anchor.y);
        ctx.quadraticCurveTo(control.x, control.y, end.x, end.y);
        ctx.strokeStyle = `rgba(126, 158, 137, ${Math.pow(life, 1.4) * grow * 0.72})`;
        ctx.lineWidth = 0.95;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      if (points.length) frame = window.requestAnimationFrame(draw);
    };

    const leave = () => { lastPointer = null; };
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", leave);
    document.addEventListener("mouseleave", leave);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", leave);
      document.removeEventListener("mouseleave", leave);
      if (frame) window.cancelAnimationFrame(frame);
      points.length = 0;
      ctx.clearRect(0, 0, width, height);
    };
  }, []);

  return <canvas ref={canvasRef} className="tech-cursor-canvas" aria-hidden="true" />;
}
