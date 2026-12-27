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
    const points = [];
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let frame = 0;
    let lastPointer = null;
    const GRID_SIZE = 44;
    const cellColors = [
      [243, 111, 67],  // site orange
      [73, 103, 90],   // site green
      [211, 156, 111], // muted warm accent
      [126, 151, 133], // soft sage
    ];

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
        points.push({ x, y, time, node: false });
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
        const node = points.length > 0 && (points[points.length - 1].distanceFromNode || 0) + segmentDistance >= NODE_DISTANCE;
        points.push({ x: px, y: py, time, node, distanceFromNode: node ? 0 : (points[points.length - 1].distanceFromNode || 0) + segmentDistance });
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

      // Softly illuminate nearby grid cells within a 3cm radius (CSS pixels
      // at the standard 96dpi conversion). The falloff keeps the outer edge faint.
      if (lastPointer) {
        const HOVER_RADIUS = 3 * 96 / 2.54;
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
            const alpha = 0.015 + falloff * 0.115;
            const color = cellColors[Math.abs((cellX * 7 + cellY * 13) % cellColors.length)];
            ctx.fillStyle = `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`;
            ctx.fillRect(cellX * GRID_SIZE + 1, cellY * GRID_SIZE + 1, GRID_SIZE - 1, GRID_SIZE - 1);
          }
        }
      }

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

      if (points.length) frame = window.requestAnimationFrame(draw);
    };

    const leave = () => {
      lastPointer = null;
      if (!frame) frame = window.requestAnimationFrame(draw);
    };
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
