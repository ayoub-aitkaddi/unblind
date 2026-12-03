import { useEffect, useRef } from "react";
import { rng } from "../stats/math";

/**
 * A live, generated "event display": a collider detector seen end-on, with charged-particle
 * tracks curving in the magnetic field and energy deposits in the calorimeter. Each few seconds
 * a new collision is drawn; now and then one of them carries a pair of bright tracks — a candidate.
 * It is the brand's photograph: no stock image, every visitor sees different collisions.
 */
export function EventDisplay() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext("2d");
    if (!g) return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, alive = true, seed = 7, t0 = performance.now();
    type Track = { phi: number; k: number; len: number; bright: boolean };
    type Tower = { phi: number; e: number; bright: boolean };
    let tracks: Track[] = [], towers: Tower[] = [];
    const newEvent = () => {
      const r = rng(seed++);
      const n = 26 + Math.floor(r() * 30);
      const candidate = seed % 3 === 0;
      tracks = Array.from({ length: n }, () => ({ phi: r() * Math.PI * 2, k: (r() - 0.5) * 2.6, len: 0.35 + r() * 0.6, bright: false }));
      towers = Array.from({ length: 10 + Math.floor(r() * 10) }, () => ({ phi: r() * Math.PI * 2, e: 0.15 + r() * 0.5, bright: false }));
      if (candidate) {
        const phi = r() * Math.PI * 2;
        [phi, phi + Math.PI + (r() - 0.5) * 0.5].forEach((p) => {
          tracks.push({ phi: p, k: (r() - 0.5) * 0.35, len: 1, bright: true });
          towers.push({ phi: p, e: 1, bright: true });
        });
      }
      t0 = performance.now();
    };
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = c.clientWidth * dpr;
      c.height = c.clientHeight * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (now: number) => {
      const w = c.clientWidth, h = c.clientHeight;
      const cx = w * 0.5, cy = h * 0.5;
      const R = Math.max(w, h) * 0.46;
      const p = still ? 1 : Math.min(1, (now - t0) / 1400);
      const ease = 1 - Math.pow(1 - p, 3);
      g.clearRect(0, 0, w, h);
      // detector layers
      g.lineWidth = 1;
      [0.12, 0.2, 0.28, 0.36, 0.46, 0.62, 0.66, 0.86, 0.9].forEach((f, i) => {
        g.strokeStyle = `rgba(160,172,205,${i > 4 ? 0.12 : 0.08})`;
        g.beginPath(); g.arc(cx, cy, R * f, 0, Math.PI * 2); g.stroke();
      });
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        g.strokeStyle = "rgba(160,172,205,0.06)";
        g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.62, cy + Math.sin(a) * R * 0.62); g.lineTo(cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9); g.stroke();
      }
      // tracks: arcs from the vertex, curvature k
      tracks.forEach((t) => {
        const L = R * 0.6 * t.len * ease;
        g.strokeStyle = t.bright ? "rgba(255,107,79,0.95)" : "rgba(242,193,78,0.42)";
        g.lineWidth = t.bright ? 2.4 : 1.1;
        g.beginPath();
        let x = cx, y = cy, a = t.phi;
        g.moveTo(x, y);
        const steps = 40;
        for (let s = 0; s < steps; s++) {
          a += (t.k / steps) * 1.2;
          x += Math.cos(a) * (L / steps);
          y += Math.sin(a) * (L / steps);
          g.lineTo(x, y);
        }
        g.stroke();
      });
      // calorimeter deposits
      towers.forEach((t) => {
        const r0 = R * 0.66, r1 = r0 + R * 0.22 * t.e * ease;
        g.strokeStyle = t.bright ? "rgba(255,107,79,0.9)" : "rgba(111,190,214,0.45)";
        g.lineWidth = t.bright ? 7 : 5;
        g.beginPath(); g.moveTo(cx + Math.cos(t.phi) * r0, cy + Math.sin(t.phi) * r0); g.lineTo(cx + Math.cos(t.phi) * r1, cy + Math.sin(t.phi) * r1); g.stroke();
      });
      g.fillStyle = "#f1f0ea";
      g.beginPath(); g.arc(cx, cy, 2.5, 0, Math.PI * 2); g.fill();
      if (!still && alive) {
        if (now - t0 > 4200) newEvent();
        raf = requestAnimationFrame(draw);
      }
    };
    size();
    newEvent();
    raf = requestAnimationFrame(draw);
    const ro = new ResizeObserver(() => { size(); if (still) draw(performance.now()); });
    ro.observe(c);
    return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);
  return <canvas ref={ref} aria-hidden="true" />;
}
