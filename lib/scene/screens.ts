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
};

/** A project standing in the sea: one wide screen, or a pair of phones. */
export function buildMonument(p: { device: "web" | "phone"; images: { src: string; w: number; h: number }[] }, aniso: number): Monument {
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

  let started = false;
  const load = () => {
    if (started) return;
    started = true;
    p.images.slice(0, 2).forEach(async (img, i) => {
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
  return { group, width, height, materials, load };
}
