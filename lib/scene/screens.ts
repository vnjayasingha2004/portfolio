import {
  ExtrudeGeometry,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Texture,
  Color,
} from "three";
import { small } from "../projects";
import { screenFragment, screenVertex } from "./shaders";

function roundedRect(w: number, h: number, r: number) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

function panel(w: number, h: number, bezel: number, radius: number, depth: number, body: MeshStandardMaterial, screen: ShaderMaterial) {
  const g = new Group();
  const shell = new ExtrudeGeometry(roundedRect(w + bezel * 2, h + bezel * 2, radius + bezel), {
    depth,
    bevelEnabled: true,
    bevelSize: 0.06,
    bevelThickness: 0.06,
    bevelSegments: 3,
    curveSegments: 14,
  });
  shell.translate(0, 0, -depth - 0.06);
  g.add(new Mesh(shell, body));
  const face = new ShapeGeometry(roundedRect(w, h, radius), 14);
  const pos = face.attributes.position;
  const uv = face.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  const m = new Mesh(face, screen);
  m.position.z = 0.012;
  g.add(m);
  return g;
}

export type Monument = {
  group: Group;
  width: number;
  height: number;
  materials: ShaderMaterial[];
  load: () => void;
  playing: boolean;
  play: (on: boolean) => void;
  /** How far the film has slid in over the still, 0 to 1. Missing when the project has no film. */
  film?: () => number;
};

const WIDTH = 1600;
const HEIGHT = 900;

/** A silent, looping recording. The still stays up until the first frame is ready, and for good if it never is. */
function buildFilm(src: string, screen: ShaderMaterial) {
  const video = document.createElement("video");
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = "auto";
  const phone = window.innerWidth < 760;
  // three reads the texture size from these
  video.width = phone ? WIDTH / 2 : WIDTH;
  video.height = phone ? HEIGHT / 2 : HEIGHT;
  // No colour space here: an sRGB texture sends every frame down a slow path, so the shader converts it instead
  const tex = new Texture(video);
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.generateMipmaps = false;
  let shown = 0;
  let last = 0;
  // Upload each frame once, as the browser presents it; polling the clock shows some late and some twice
  const onFrame = () => {
    tex.needsUpdate = true;
    video.requestVideoFrameCallback(onFrame);
  };
  const perFrame = "requestVideoFrameCallback" in video;
  if (perFrame) video.requestVideoFrameCallback(onFrame);
  video.addEventListener("loadeddata", () => {
    screen.uniforms.uB.value = tex;
    screen.uniforms.uFilm.value = 1;
    tex.needsUpdate = true;
    last = performance.now();
  });
  video.src = phone ? small(src) : src;
  return {
    play(on: boolean) {
      if (on) return void video.play().catch(() => {});
      video.pause();
      video.currentTime = 0;
    },
    slide() {
      if (!last || video.readyState < 2) return shown;
      const now = performance.now();
      shown = Math.min(1, shown + Math.min(now - last, 50) / 700);
      last = now;
      if (!perFrame) tex.needsUpdate = true;
      return 1 - Math.pow(1 - shown, 3);
    },
  };
}

/** A project standing in the sea: one wide screen, or a pair of phones. */
export function buildMonument(p: { device: "web" | "phone"; film?: string; images: { src: string; w: number; h: number }[] }, aniso: number): Monument {
  const group = new Group();
  const body = new MeshStandardMaterial({ color: "#14191c", roughness: 0.32, metalness: 0.55 });
  const blank = new Texture();
  const make = () =>
    new ShaderMaterial({
      vertexShader: screenVertex,
      fragmentShader: screenFragment,
      uniforms: {
        uA: { value: blank },
        uB: { value: blank },
        uMix: { value: 0 },
        uFilm: { value: 0 },
        uLight: { value: 1 },
        uFogCol: { value: new Color() },
        uNear: { value: 60 },
        uFar: { value: 400 },
      },
    });
  const materials: ShaderMaterial[] = [];
  let width: number;
  let height: number;

  if (p.device === "web") {
    width = 16.4;
    const h = (16 * p.images[0].h) / p.images[0].w;
    height = h + 0.9;
    const mat = make();
    materials.push(mat);
    const s = panel(16, h, 0.2, 0.22, 0.42, body, mat);
    s.position.y = h / 2 + 0.75;
    group.add(s);
    for (const x of [-4.6, 4.6]) {
      const leg = new Mesh(new ExtrudeGeometry(roundedRect(0.5, 44, 0.2), { depth: 0.35, bevelEnabled: false }), body);
      leg.position.set(x, -20.9, -0.55);
      group.add(leg);
    }
  } else {
    width = 11.4;
    height = 11.4;
    p.images.slice(0, 2).forEach((img, i) => {
      const h = i ? 10 : 11;
      const w = (h * img.w) / img.h;
      const mat = make();
      materials.push(mat);
      const s = panel(w, h, 0.16, 0.62, 0.36, body, mat);
      s.position.set(i ? 3 : -2.8, h / 2 - (i ? 0.7 : 0.35), i ? -1.6 : 0);
      s.rotation.set(0, i ? -0.2 : 0.14, i ? -0.035 : 0.02);
      group.add(s);
    });
  }

  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  const still = !p.film || nav.connection?.saveData || matchMedia("(prefers-reduced-motion: reduce)").matches;
  let film: ReturnType<typeof buildFilm> | undefined;
  let started = false;
  const load = () => {
    if (started) return;
    started = true;
    if (!still) film = buildFilm(p.film!, materials[0]);
    p.images.slice(0, still ? 2 : 1).forEach(async (img, i) => {
      // Decoded off the main thread, so a large screenshot doesn't interrupt the scroll
      const file = await fetch(window.innerWidth < 760 ? small(img.src) : img.src);
      const tex = new Texture(await createImageBitmap(await file.blob(), { imageOrientation: "flipY" }));
      tex.flipY = false;
      tex.colorSpace = SRGBColorSpace;
      tex.anisotropy = aniso;
      tex.minFilter = LinearMipmapLinearFilter;
      tex.magFilter = LinearFilter;
      tex.needsUpdate = true;
      if (p.device === "phone") materials[i].uniforms.uA.value = tex;
      else materials[0].uniforms[i ? "uB" : "uA"].value = tex;
    });
  };
  const monument: Monument = {
    group,
    width,
    height,
    materials,
    load,
    playing: false,
    play(on) {
      monument.playing = on;
      film?.play(on);
    },
    film: still ? undefined : () => film?.slide() ?? 0,
  };
  return monument;
}
