"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { projects } from "@/lib/projects";
import type { Mode, World } from "@/lib/scene/world";
import { bindScroll, type ScrollEffects } from "@/lib/scrollEffects";

let lenis: Lenis | null = null;
export const getLenis = () => lenis;

const sceneProjects = projects.map(({ device, film, images }) => ({ device, film, images: images.slice(0, 2) }));

/** The sea behind every page. One loop drives smooth scrolling, the 3D world and the scroll-linked text. */
export function Stage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname();
  const effects = useRef<ScrollEffects | null>(null);
  const world = useRef<World | null>(null);
  const first = useRef(true);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!calm) lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95, anchors: true });
    effects.current = bindScroll(calm);
    let raf = 0;
    let last = performance.now();
    let gone = false;
    let previous = -1;
    let jumping = 0;

    // The opening scene says when the curtain lifts; if that was before the models arrived, there is no rise to play
    let opened = false;
    const onOpen = () => {
      opened = true;
      world.current?.start();
    };
    window.addEventListener("stage:open", onOpen, { once: true });

    const reveal = () => window.dispatchEvent(new Event("stage:ready"));
    const tell = (k: number) => window.dispatchEvent(new CustomEvent("stage:progress", { detail: k }));

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = (now - last) / 1000;
      last = now;
      lenis?.raf(now);
      const fx = effects.current!;
      const w = world.current;
      const state = fx.read();
      if (w) {
        w.mode = state.mode as Mode;
        w.holds = state.holds;
        // A new page can ask for somewhere far along the coast: fade there instead of racing past everything
        if (previous >= 0 && Math.abs(state.t - previous) > 1.6 && !calm) {
          canvas.classList.add("is-jumping");
          jumping = now + 320;
        }
        if (jumping && now > jumping) {
          w.target = state.t;
          w.jump();
          jumping = 0;
          canvas.classList.remove("is-jumping");
        } else if (!jumping) w.target = state.t;
        previous = state.t;
        if (!state.covered) w.frame(dt);
      }
      fx.paint(w ? w.now : state.t);
    };
    raf = requestAnimationFrame(tick);

    const onResize = () => {
      world.current?.resize();
      effects.current?.measure();
    };
    const onMove = (e: PointerEvent) => e.pointerType !== "touch" && world.current?.point(e.clientX, e.clientY);
    const onDown = (e: PointerEvent) => world.current?.point(e.clientX, e.clientY, true);
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });

    (async () => {
      try {
        const { World } = await import("@/lib/scene/world");
        if (gone) return;
        const w = new World(canvas, sceneProjects);
        w.calm = calm;
        await w.load(tell);
        if (gone) return w.dispose();
        const s = effects.current!.read();
        w.target = s.t;
        w.holds = s.holds;
        w.mode = s.mode as Mode;
        w.jump();
        world.current = w;
        canvas.classList.add("is-live");
        if (process.env.NODE_ENV === "development") (window as unknown as { world: World }).world = w;
        if (opened) w.start(true);
        requestAnimationFrame(reveal);
      } catch {
        // No WebGL: the painted sky in CSS stays, and the page works without the sea
        document.documentElement.classList.add("no-sea");
        reveal();
      }
    })();

    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("stage:open", onOpen);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      world.current?.dispose();
      world.current = null;
      effects.current?.dispose();
      lenis?.destroy();
      lenis = null;
    };
  }, []);

  useEffect(() => {
    if (!first.current && !window.location.hash) {
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo(0, 0);
    }
    first.current = false;
    effects.current?.collect();
  }, [pathname]);

  return <canvas ref={canvasRef} className="sea" aria-hidden="true" />;
}
