"use client";

import { useEffect, useRef } from "react";

export default function CursorTech() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !ctx) return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) return;

    const GRID_SIZE = 44;
    const HOVER_RADIUS = (3 * 96) / 2.54;
    const TRAIL_LIFETIME = 2050;
    const NODE_SPACING = 84;
    const MAX_POINTS = 300;
    const SAMPLE_DISTANCE = 1.25;
    const ACCENT = [255, 128, 87];
    const CYAN = [112, 184, 192];
    const VIOLET = [139, 132, 190];
    const cellColors = [
      [255, 128, 87],
      [96, 170, 130],
      [236, 166, 111],
      [143, 181, 151],
    ];

    const points = [];
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let frame = 0;
    let lastFrameTime = 0;
    let lastMoveAt = 0;
    let lastPointer = null;
    let target = null;
    let head = null;
    let pathDistance = 0;
    let disabled = false;
    let startNewStroke = false;

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    const mix = (a, b, t) => a + (b - a) * t;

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

    const addTrailPoint = (x, y, time, force = false, breakBefore = false) => {
      const previous = points[points.length - 1];
      if (!previous || breakBefore) {
        points.push({ x, y, time, node: false, distance: 0, breakBefore });
        if (points.length > MAX_POINTS) points.splice(0, points.length - MAX_POINTS);
        return;
      }

      const distance = Math.hypot(x - previous.x, y - previous.y);
      if (!force && distance < SAMPLE_DISTANCE) return;
      if (distance > 0) pathDistance += distance;
      const node = pathDistance >= NODE_SPACING;
      if (node) pathDistance %= NODE_SPACING;
      points.push({ x, y, time, node, distance: pathDistance });
      if (points.length > MAX_POINTS) points.splice(0, points.length - MAX_POINTS);
    };

    const drawGridHover = () => {
      if (!lastPointer) return;
      const minX = Math.floor((lastPointer.x - HOVER_RADIUS) / GRID_SIZE);
      const maxX = Math.floor((lastPointer.x + HOVER_RADIUS) / GRID_SIZE);
      const minY = Math.floor((lastPointer.y - HOVER_RADIUS) / GRID_SIZE);
      const maxY = Math.floor((lastPointer.y + HOVER_RADIUS) / GRID_SIZE);

      for (let cellY = minY; cellY <= maxY; cellY++) {
        for (let cellX = minX; cellX <= maxX; cellX++) {
          const centerX = (cellX + 0.5) * GRID_SIZE;
          const centerY = (cellY + 0.5) * GRID_SIZE;
          const distance = Math.hypot(centerX - lastPointer.x, centerY - lastPointer.y);
          if (distance > HOVER_RADIUS) continue;
          const falloff = Math.pow(1 - distance / HOVER_RADIUS, 1.7);
          const alpha = 0.035 + falloff * 0.245;
          const color = cellColors[Math.abs((cellX * 7 + cellY * 13) % cellColors.length)];
          ctx.fillStyle = `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`;
          ctx.fillRect(cellX * GRID_SIZE + 1, cellY * GRID_SIZE + 1, GRID_SIZE - 1, GRID_SIZE - 1);
        }
      }
    };

    const drawTrail = (now, speed) => {
      if (!points.length) return;
      while (points.length && now - points[0].time > TRAIL_LIFETIME) points.shift();
      if (!points.length) return;

      const count = points.length;
      const speedFactor = clamp(speed / 1500, 0, 1);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let i = 0; i < count - 1; i++) {
        const p1 = points[i];
        const p0 = points[p1.breakBefore ? i : Math.max(0, i - 1)];
        const p2 = points[i + 1];
        const p3 = points[Math.min(count - 1, i + 2)];
        if (p2.breakBefore) continue;
        const c1x = p1.x + (p2.x - p0.x) / 6;
        const c1y = p1.y + (p2.y - p0.y) / 6;
        const c2x = p2.x - (p3.x - p1.x) / 6;
        const c2y = p2.y - (p3.y - p1.y) / 6;
        const progress = (i + 1) / Math.max(1, count - 1);
        const ageFade = Math.pow(clamp(1 - (now - p2.time) / TRAIL_LIFETIME, 0, 1), 1.12);
        const alpha = ageFade * (0.27 + 0.68 * Math.pow(progress, 1.12));
        if (alpha < 0.006) continue;

        const blend = clamp(progress, 0, 1);
        const base = blend < 0.52
          ? VIOLET.map((value, index) => mix(value, CYAN[index], blend / 0.52))
          : CYAN.map((value, index) => mix(value, ACCENT[index], (blend - 0.52) / 0.48));
        const rgb = `${Math.round(base[0])}, ${Math.round(base[1])}, ${Math.round(base[2])}`;
        const lineWidth = 1.18 + speedFactor * 0.24;

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2.x, p2.y);
        ctx.strokeStyle = `rgba(${rgb}, ${alpha * 0.17})`;
        ctx.lineWidth = lineWidth + 1.8;
        ctx.shadowColor = `rgba(255, 128, 87, ${alpha * 0.16})`;
        ctx.shadowBlur = progress > 0.58 ? 4 : 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2.x, p2.y);
        ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
        ctx.lineWidth = lineWidth;
        ctx.shadowBlur = 0;
        ctx.stroke();

        if (p2.node) {
          const nodeAge = Math.max(0, now - p2.time);
          const pulse = Math.exp(-nodeAge / 185);
          const nodeAlpha = ageFade * (0.2 + pulse * 0.48) * (0.5 + progress * 0.5);
          if (nodeAlpha > 0.015) {
            const size = 2.35 + pulse * 0.55;
            ctx.fillStyle = `rgba(255, 190, 164, ${nodeAlpha})`;
            ctx.shadowColor = `rgba(255, 128, 87, ${nodeAlpha * 0.35})`;
            ctx.shadowBlur = 3;
            ctx.fillRect(Math.round(p2.x - size / 2), Math.round(p2.y - size / 2), size, size);
            ctx.shadowBlur = 0;
          }
        }
      }

      const newest = points[count - 1];
      const headAge = Math.max(0, now - lastMoveAt);
      const headFade = clamp(1 - Math.max(0, headAge - 90) / 560, 0, 1);
      if (headFade > 0.01 && newest) {
        ctx.beginPath();
        ctx.arc(head.x, head.y, 1.95, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 176, 145, ${0.98 * headFade})`;
        ctx.shadowColor = `rgba(255, 128, 87, ${0.34 * headFade})`;
        ctx.shadowBlur = 5;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    };

    const draw = (time) => {
      frame = 0;
      if (disabled) return;
      const now = Number.isFinite(time) ? time : performance.now();
      const dt = lastFrameTime ? clamp((now - lastFrameTime) / 1000, 0.001, 0.032) : 1 / 60;
      lastFrameTime = now;
      ctx.clearRect(0, 0, width, height);

      if (target && head) {
        const dx = target.x - head.x;
        const dy = target.y - head.y;
        // Critically damped spring: responsive at low speed, naturally stretched at high speed.
        const stiffness = 58;
        const damping = 15;
        head.vx += (dx * stiffness - head.vx * damping) * dt;
        head.vy += (dy * stiffness - head.vy * damping) * dt;
        head.x += head.vx * dt;
        head.y += head.vy * dt;
        if (Math.hypot(target.x - head.x, target.y - head.y) < 0.12 && Math.hypot(head.vx, head.vy) < 1.2) {
          head.x = target.x;
          head.y = target.y;
          head.vx = 0;
          head.vy = 0;
        }
        if (Math.hypot(head.vx, head.vy) > 0.7) addTrailPoint(head.x, head.y, now);
      }

      const speed = head ? Math.hypot(head.vx, head.vy) : 0;
      drawGridHover();
      drawTrail(now, speed);

      const hasFreshPointer = target && now - lastMoveAt < 55;
      const headStillMoving = target && speed > 0.65;
      const hasFadingTrail = points.length > 0;
      if (hasFreshPointer || headStillMoving || hasFadingTrail) {
        frame = window.requestAnimationFrame(draw);
      } else {
        lastFrameTime = 0;
      }
    };

    const schedule = () => {
      if (!frame && !disabled) frame = window.requestAnimationFrame(draw);
    };

    const move = (event) => {
      if (disabled || event.pointerType === "touch") return;
      const now = performance.now();
      const x = event.clientX;
      const y = event.clientY;
      lastPointer = { x, y };
      target = { x, y };
      lastMoveAt = now;
      if (!head) {
        head = { x, y, vx: 0, vy: 0 };
        addTrailPoint(x, y, now, true, startNewStroke);
        startNewStroke = false;
      }
      schedule();
    };

    const leave = () => {
      lastPointer = null;
      target = null;
      head = null;
      pathDistance = 0;
      startNewStroke = true;
      lastMoveAt = 0;
      schedule();
    };

    const onMotionChange = (event) => {
      disabled = event.matches;
      if (disabled) {
        if (frame) window.cancelAnimationFrame(frame);
        frame = 0;
        points.length = 0;
        target = null;
        head = null;
        pathDistance = 0;
        startNewStroke = true;
        lastPointer = null;
        ctx.clearRect(0, 0, width, height);
      } else {
        lastFrameTime = 0;
      }
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", leave);
    document.addEventListener("mouseleave", leave);
    reducedMotion.addEventListener?.("change", onMotionChange);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", leave);
      document.removeEventListener("mouseleave", leave);
      reducedMotion.removeEventListener?.("change", onMotionChange);
      if (frame) window.cancelAnimationFrame(frame);
      points.length = 0;
      ctx.clearRect(0, 0, width, height);
    };
  }, []);

  return <canvas ref={canvasRef} className="tech-cursor-canvas" aria-hidden="true" />;
}
