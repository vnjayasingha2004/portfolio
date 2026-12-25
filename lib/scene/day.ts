import { Color, MathUtils, Vector3 } from "three";

/** One moment of the day. Angles are radians: az 0 is straight ahead, el is height above the horizon. */
type Hour = {
  horizon: string;
  mid: string;
  zenith: string;
  sun: string;
  az: number;
  el: number;
  size: number;
  sea: string;
  key: number;
  fill: number;
  stars: number;
};

/** Chapter 0 is the opening, 1 the statement, 2 to 9 the projects, 10 and 11 are underwater, 12 is contact. */
export const HOURS: Hour[] = [
  { horizon: "#ffa978", mid: "#ffd3b3", zenith: "#a7c4cf", sun: "#fff1d6", az: 0.13, el: 0.17, size: 0.062, sea: "#2f6472", key: 2.2, fill: 1.3, stars: 0 },
  { horizon: "#ffdcae", mid: "#dfe9e2", zenith: "#93c1cc", sun: "#fff6e0", az: 0.2, el: 0.34, size: 0.05, sea: "#27707a", key: 2.6, fill: 1.5, stars: 0 },
  { horizon: "#fbe4ba", mid: "#d2e6e0", zenith: "#86bdcc", sun: "#fff9e8", az: 0.27, el: 0.5, size: 0.05, sea: "#1f727c", key: 2.7, fill: 1.6, stars: 0 },
  { horizon: "#f6ead0", mid: "#c3e2e2", zenith: "#79b8cb", sun: "#fffaf0", az: -0.3, el: 0.7, size: 0.05, sea: "#17737e", key: 2.8, fill: 1.7, stars: 0 },
  { horizon: "#ecf0e2", mid: "#b6dfe3", zenith: "#6ab2ca", sun: "#fffdf8", az: 0.25, el: 0.86, size: 0.05, sea: "#127682", key: 2.9, fill: 1.75, stars: 0 },
  { horizon: "#e2f2ee", mid: "#a9dbe3", zenith: "#5dabc9", sun: "#ffffff", az: -0.2, el: 1.0, size: 0.05, sea: "#0c7a86", key: 3, fill: 1.8, stars: 0 },
  { horizon: "#e6f7f0", mid: "#93d6e0", zenith: "#45a0c4", sun: "#ffffff", az: 0, el: 1.25, size: 0.05, sea: "#068590", key: 3.1, fill: 1.9, stars: 0 },
  { horizon: "#fae9c0", mid: "#bfdcd2", zenith: "#74b0bd", sun: "#fff7dd", az: -0.3, el: 0.75, size: 0.05, sea: "#16787c", key: 2.8, fill: 1.7, stars: 0 },
  { horizon: "#ffbe5e", mid: "#ffdc98", zenith: "#c5cdb0", sun: "#fff3c9", az: 0.1, el: 0.2, size: 0.06, sea: "#3b6a5f", key: 2.6, fill: 1.4, stars: 0 },
  { horizon: "#ff7433", mid: "#b8483c", zenith: "#1d3a52", sun: "#ffd9a0", az: -0.05, el: 0.055, size: 0.085, sea: "#20303f", key: 1.7, fill: 1.0, stars: 0.1 },
  { horizon: "#c4573a", mid: "#4b3a4a", zenith: "#0f2538", sun: "#ff9a5c", az: -0.05, el: -0.05, size: 0.085, sea: "#122834", key: 0.9, fill: 0.9, stars: 0.4 },
  { horizon: "#1f465a", mid: "#0f2c40", zenith: "#06121f", sun: "#dfe9ee", az: 0.16, el: 0.2, size: 0.03, sea: "#041622", key: 0.7, fill: 0.7, stars: 1 },
  { horizon: "#2b5a68", mid: "#11303f", zenith: "#050f1b", sun: "#e9f1ee", az: 0.005, el: 0.27, size: 0.025, sea: "#031420", key: 0.8, fill: 0.75, stars: 1 },
];

/** Minutes past midnight at each chapter. */
const CLOCK = [358, 402, 440, 490, 562, 635, 742, 905, 1015, 1092, 1110, 1140, 1215];
export const LAST = HOURS.length - 1;
/** The chapter where the camera goes under. */
export const DIVE = LAST - 2;

export function clockAt(t: number) {
  const i = Math.min(LAST - 1, Math.max(0, Math.floor(t)));
  const m = Math.round(MathUtils.lerp(CLOCK[i], CLOCK[i + 1], MathUtils.clamp(t - i, 0, 1)));
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** Ink that reads on that chapter's sky. */
export const inkAt = (chapter: number) => (chapter >= DIVE - 1 ? "light" : "dark");

const parsed = HOURS.map((h) => ({
  ...h,
  horizon: new Color(h.horizon),
  mid: new Color(h.mid),
  zenith: new Color(h.zenith),
  sun: new Color(h.sun),
  sea: new Color(h.sea),
}));

export class Daylight {
  horizon = new Color();
  mid = new Color();
  zenith = new Color();
  sun = new Color();
  sea = new Color();
  dir = new Vector3();
  size = 0;
  key = 0;
  fill = 0;
  stars = 0;

  /** `lift` raises the moon on tall screens, clear of the text. */
  set(t: number, lift = 0) {
    const i = Math.min(LAST - 1, Math.max(0, Math.floor(t)));
    const k = MathUtils.smoothstep(t - i, 0, 1);
    const a = parsed[i];
    const b = parsed[i + 1];
    for (const c of ["horizon", "mid", "zenith", "sun", "sea"] as const) this[c].lerpColors(a[c], b[c], k);
    const az = MathUtils.lerp(a.az, b.az, k);
    const el = MathUtils.lerp(a.el, b.el, k) + lift * MathUtils.smoothstep(t, DIVE + 1, LAST);
    this.dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    for (const n of ["size", "key", "fill", "stars"] as const) this[n] = MathUtils.lerp(a[n], b[n], k);
  }
}
