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
    let lastMoveTime = 0;
    let pointerInside = true;
    const points = [];
    const maxPoints = 220;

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
      const now = performance.now();
      lastMoveTime = now;
      pointerInside = true;
      const next = { x: event.clientX, y: event.clientY, time: now };
      if (!lastSample) { points.unshift(next); lastSample = next; return; }
      const dx = next.x - lastSample.x;
      const dy = next.y - lastSample.y;
      const distance = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.ceil(distance / 6));
      for (let i = steps; i >= 1; i--) {
        const t = i / steps;
        points.unshift({ x: lastSample.x + dx * t, y: lastSample.y + dy * t, time: now });
      }
      lastSample = next;
      if (points.length > maxPoints) points.length = maxPoints;
    };

    const leave = () => { lastSample = null; pointerInside = false; };

    const drawSegment = (a, b, alpha, color, lineWidth = 1) => {
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.lineTo(b.x, b.y);
      context.strokeStyle = color.replace("ALPHA", String(alpha));
      context.lineWidth = lineWidth;
      context.lineCap = "square";
      context.stroke();
    };

    const drawCurve = (a, control, b, alpha, color, lineWidth = 0.9) => {
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.quadraticCurveTo(control.x, control.y, b.x, b.y);
      context.strokeStyle = color.replace("ALPHA", String(alpha));
      context.lineWidth = lineWidth;
      context.lineCap = "round";
      context.stroke();
    };

    const square = (x, y, size, alpha, color) => {
      context.fillStyle = color.replace("ALPHA", String(alpha));
      context.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size);
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      const now = performance.now();
      const idleFor = lastMoveTime ? now - lastMoveTime : Infinity;
      const idleFade = Math.max(0, 1 - Math.max(0, idleFor - 320) / 1050);
      if (points.length > 3 && idleFade > 0.005) {
        // The pointer is the bright head. Every older point is part of its fading wake.
        for (let i = 0; i < points.length - 1; i++) {
          const p = points[i];
          const n = points[i + 1];
          // Older points dissolve quickly; the newest section stays crisp.
          const progress = i / Math.max(1, points.length - 1);
          const fade = Math.pow(1 - progress, 1.65) * idleFade;
          drawSegment(p, n, fade * 0.92, "rgba(243, 111, 67, ALPHA)", 1.05);

          // Keep only occasional square joints, not a dotted-looking line.
          if (i > 0 && i % 30 === 0) square(p.x, p.y, 3.5, fade * 0.9, "rgba(255, 232, 215, ALPHA)");
        }

        // Branches are born just behind the head, extend as the head moves on,
        // and then fade away with the rest of the trail.
        for (let i = 18; i < points.length - 18; i += 42) {
          const anchor = points[i];
          const ahead = points[Math.max(0, i - 3)];
          const behind = points[Math.min(points.length - 1, i + 3)];
          const dx = ahead.x - behind.x;
          const dy = ahead.y - behind.y;
          const directionLength = Math.hypot(dx, dy) || 1;
          const tx = dx / directionLength;
          const ty = dy / directionLength;
          const side = (Math.floor(i / 42) % 2 === 0) ? 1 : -1;
          const nx = -ty * side;
          const ny = tx * side;
          const fade = Math.max(0, 1 - i / points.length) * idleFade;
          const grow = Math.min(1, Math.max(0, (i - 5) / 30));
          const length = (27 + (i % 4) * 8) * grow;
          const control = {
            x: anchor.x + nx * length * 0.62 + tx * length * 0.12,
            y: anchor.y + ny * length * 0.62 + ty * length * 0.12,
          };
          const tip = {
            x: anchor.x + nx * length + tx * length * 0.38,
            y: anchor.y + ny * length + ty * length * 0.38,
          };
          const branchAlpha = fade * grow * 0.78;
          drawCurve(anchor, control, tip, branchAlpha, "rgba(126, 158, 137, ALPHA)", 0.95);

          // A shorter secondary spur unfolds after the main branch has grown.
          if (i % 84 === 18 && grow > 0.45) {
            const spurGrow = Math.min(1, (grow - 0.25) * 1.35);
            const spur = {
              x: elbow.x + (nx * 18 - tx * 7) * spurGrow,
              y: elbow.y + (ny * 18 - ty * 7) * spurGrow,
            };
            const spurControl = {
              x: control.x + (nx * 10 - tx * 4) * spurGrow,
              y: control.y + (ny * 10 - ty * 4) * spurGrow,
            };
            drawCurve(control, spurControl, spur, branchAlpha * spurGrow * 0.82, "rgba(243, 111, 67, ALPHA)", 0.8);
          }
        }
      }
      frame = window.requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", leave);
    document.addEventListener("mouseleave", leave);
    window.addEventListener("pointerenter", () => { pointerInside = true; });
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
