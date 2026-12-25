import { clockAt, DIVE, LAST } from "@/lib/scene/day";

type Chapter = { ch: number; start: number; end: number };
type Copy = { parts: HTMLElement[]; start: number; end: number; opening: boolean };
type Row = { el: HTMLElement; top: number; dir: number };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const out = (k: number) => 1 - Math.pow(1 - k, 3);

/**
 * Turns scroll position into a chapter of the day, and drives the text that moves with it.
 *  data-ch="n"        a section that owns chapter n
 *  data-copy          its text blurs in on arrival and out on leaving
 *  data-words         words come into focus one by one
 *  data-row="±1"      slides in from the side
 *  data-reveal        plays once when it first appears
 *  data-focus="n"     (pages without chapters) where along the coast to look
 */
export function bindScroll(calm: boolean) {
  let chapters: Chapter[] = [];
  let copies: Copy[] = [];
  let rows: Row[] = [];
  let words: { els: HTMLElement[]; start: number; end: number }[] = [];
  let focus: HTMLElement | null = null;
  let vh = window.innerHeight;
  const seen = new WeakSet<Element>();
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      }),
    { rootMargin: "0px 0px -12% 0px" },
  );

  const measure = () => {
    vh = window.innerHeight;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - vh;
    const box = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { top: r.top + y, height: r.height };
    };
    chapters = Array.from(document.querySelectorAll<HTMLElement>("[data-ch]")).map((el) => {
      const b = box(el);
      const start = Math.min(b.top, max);
      return { ch: Number(el.dataset.ch), start, end: Math.max(start, Math.min(max, b.top + b.height - vh)) };
    });
    copies = Array.from(document.querySelectorAll<HTMLElement>("[data-copy]")).map((el) => {
      const b = box(el.closest("[data-ch]")!);
      return { parts: Array.from(el.children) as HTMLElement[], start: b.top, end: b.top + b.height - vh, opening: el.dataset.copy === "opening" };
    });
    words = Array.from(document.querySelectorAll<HTMLElement>("[data-words]")).map((el) => {
      const b = box(el.closest("[data-ch]") ?? el);
      return { els: Array.from(el.querySelectorAll<HTMLElement>(".w")), start: b.top - vh * 0.45, end: b.top + b.height - vh * 1.25 };
    });
    rows = Array.from(document.querySelectorAll<HTMLElement>("[data-row]")).map((el) => {
      const before = el.style.transform;
      el.style.transform = "none";
      const top = box(el).top;
      el.style.transform = before;
      return { el, top, dir: Number(el.dataset.row) };
    });
  };

  const collect = () => {
    focus = document.querySelector<HTMLElement>("[data-focus]");
    document.querySelectorAll("[data-reveal]").forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      io.observe(el);
    });
    measure();
  };

  const ro = new ResizeObserver(() => measure());
  ro.observe(document.body);
  document.fonts?.ready.then(measure);
  collect();

  const holds = new Array(LAST + 1).fill(0) as number[];

  const read = () => {
    const y = window.scrollY;
    if (!chapters.length) {
      const mode = focus?.dataset.mode ?? "index";
      return { t: Number(focus?.dataset.focus ?? DIVE + 1), holds, mode, covered: mode === "case" && y > vh * 1.15 };
    }
    let t = chapters[0].ch;
    chapters.forEach((c, i) => {
      holds[c.ch] = c.end > c.start ? clamp((y - c.start) / (c.end - c.start)) : 0;
      const prev = chapters[i - 1];
      if (prev && y > prev.end && y < c.start) t = prev.ch + ((y - prev.end) / (c.start - prev.end)) * (c.ch - prev.ch);
      else if (y >= c.start) t = c.ch;
    });
    return { t, holds, mode: "home", covered: false };
  };

  const put = (el: HTMLElement, opacity: number, y: number, blur: number) => {
    const key = `${opacity.toFixed(3)}|${y.toFixed(1)}|${blur.toFixed(1)}`;
    if (el.dataset.k === key) return;
    el.dataset.k = key;
    el.style.opacity = opacity.toFixed(3);
    el.style.transform = y ? `translate3d(0,${y.toFixed(1)}px,0)` : "";
    el.style.filter = blur > 0.1 ? `blur(${blur.toFixed(1)}px)` : "";
    el.style.visibility = opacity < 0.01 ? "hidden" : "";
  };

  let clock = "";
  const paint = (t: number) => {
    const dial = document.getElementById("dial");
    if (dial) {
      const now = clockAt(t);
      const k = clamp(t / LAST);
      dial.style.setProperty("--k", k.toFixed(4));
      dial.className = `dial${t > DIVE - 0.5 ? " is-set" : t > DIVE - 1.4 ? " is-late" : ""}`;
      if (now !== clock) {
        clock = now;
        const label = dial.querySelector("span");
        if (label) label.textContent = now;
      }
    }
    if (calm) return;
    const y = window.scrollY;
    for (const c of copies) {
      if (y < c.start - vh * 1.2 || y > c.end + vh * 1.2) continue;
      const enter = c.opening ? 1 : clamp((y - (c.start - vh * 0.52)) / (vh * 0.5));
      const leave = clamp((y - c.end) / (vh * 0.42));
      c.parts.forEach((el, i) => {
        const e = out(clamp(enter * 1.5 - i * 0.12));
        const l = clamp(leave * 1.35 - i * 0.07);
        put(el, e * (1 - l), (1 - e) * 70 - l * 46, (1 - e) * 16 + l * 14);
      });
    }
    for (const w of words) {
      if (y < w.start - vh || y > w.end + vh * 1.6) continue;
      const p = clamp((y - w.start) / (w.end - w.start));
      const n = w.els.length;
      const leave = clamp((y - w.end - vh * 0.3) / (vh * 0.5));
      w.els.forEach((el, i) => {
        const e = clamp((p * (n + 7) - i) / 7);
        put(el, (0.1 + 0.9 * e) * (1 - leave), (1 - e) * 10 - leave * 40, (1 - e) * 7 + leave * 12);
      });
    }
    for (const r of rows) {
      const p = out(clamp((y + vh - r.top) / (vh * 0.62)));
      const x = (1 - p) * r.dir * 34;
      const key = x.toFixed(2);
      if (r.el.dataset.k === key) continue;
      r.el.dataset.k = key;
      r.el.style.transform = `translate3d(${key}vw,0,0)`;
      r.el.style.opacity = p.toFixed(3);
    }
  };

  const onFocus = (e: Event) => {
    if (focus) focus.dataset.focus = String((e as CustomEvent<number>).detail);
  };
  window.addEventListener("stage:focus", onFocus);

  return {
    read,
    paint,
    measure,
    collect,
    dispose() {
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("stage:focus", onFocus);
    },
  };
}

export type ScrollEffects = ReturnType<typeof bindScroll>;
