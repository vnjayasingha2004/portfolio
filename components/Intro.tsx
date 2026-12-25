"use client";

import { useEffect, useRef, useState } from "react";

// Bubbles: across, size, seconds to rise, delay
const bubbles = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 37 + 9) % 97}%`,
  width: `${5 + ((i * 7) % 5) * 4}px`,
  animationDuration: `${3.2 + ((i * 5) % 7) * 0.5}s`,
  animationDelay: `${-((i * 13) % 11) * 0.45}s`,
}));

/**
 * The page opens under the sea. The light from above grows as the models load, then the camera rises in the 3D water
 * and breaks the surface at sunrise (see `rise` in lib/scene/world.ts).
 */
export function Intro() {
  const root = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<"load" | "open" | "gone">("load");

  useEffect(() => {
    const html = document.documentElement;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = sessionStorage.getItem("seen") === "1";
    const rising = !calm && window.scrollY < 40 && !!document.querySelector(".opening");
    const born = performance.now();
    const least = calm ? 0 : seen ? 400 : 1100;
    let loaded = 0;
    let shown = seen ? 0.55 : 0;
    let ready = false;
    let hurry = false;
    let openedAt = 0;
    let last = born;
    let raf = 0;
    const timers: number[] = [];
    if (rising) html.classList.add("is-rising");

    const surface = () => html.classList.remove("is-rising");
    const open = (now: number, late = false) => {
      openedAt = now;
      sessionStorage.setItem("seen", "1");
      setPhase("open");
      window.dispatchEvent(new Event("stage:open"));
      timers.push(window.setTimeout(surface, hurry || late || html.classList.contains("no-sea") ? 0 : 1850));
      timers.push(window.setTimeout(() => setPhase("gone"), 2900));
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const goal = ready ? 1 : 0.08 + loaded * 0.8;
      shown += (goal - shown) * (1 - Math.exp(-(hurry ? 14 : 5) * dt));
      root.current?.style.setProperty("--p", calm ? "1" : shown.toFixed(4));
      // Never keep anyone waiting on a slow connection
      const late = now - born > 7000;
      if (!openedAt && (late || (ready && (calm || shown > 0.97) && (hurry || now - born > least)))) open(now, late && !ready);
    };
    raf = requestAnimationFrame(tick);

    const onProgress = (e: Event) => (loaded = (e as CustomEvent<number>).detail);
    const onReady = () => (ready = true);
    const onHurry = () => {
      hurry = true;
      if (openedAt) surface();
    };
    const inputs = ["wheel", "touchmove", "pointerdown", "keydown"];
    window.addEventListener("stage:progress", onProgress);
    window.addEventListener("stage:ready", onReady);
    inputs.forEach((n) => window.addEventListener(n, onHurry, { passive: true }));
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      surface();
      window.removeEventListener("stage:progress", onProgress);
      window.removeEventListener("stage:ready", onReady);
      inputs.forEach((n) => window.removeEventListener(n, onHurry));
    };
  }, []);

  if (phase === "gone") return null;
  return (
    <div className={`intro is-${phase}`} ref={root} aria-hidden="true">
      <div className="intro-deep">
        <i className="intro-light" />
        <i className="intro-rays" />
        {bubbles.map((style, i) => (
          <b key={i} style={style} />
        ))}
      </div>
      <i className="intro-wash" />
    </div>
  );
}
