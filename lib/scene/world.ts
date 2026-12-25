import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Daylight, DIVE, LAST } from "./day";
import { buildMonument, type Monument } from "./screens";
import {
  ceilingFragment,
  moteFragment,
  moteVertex,
  seaFragment,
  seaVertex,
  skyFragment,
  skyVertex,
} from "./shaders";

export type SceneProject = { device: "web" | "phone"; images: { src: string; w: number; h: number }[] };
export type Mode = "home" | "index" | "case";
type Pose = { x: number; y: number; z: number; sx: number; hy: number };

const { lerp, clamp, smoothstep, damp } = THREE.MathUtils;
const EYE = 1.75;
const FIRST = 2;
const expoOut = (k: number) => (k >= 1 ? 1 : k <= 0 ? 0 : 1 - Math.pow(2, -10 * k));

/** Where each project stands. They alternate sides so the boat can weave between them. */
const placeZ = (n: number) => -98 - n * 80;
export const sideOf = (n: number) => (n % 2 ? -1 : 1);

export class World {
  /** Chapter position the scroll asks for, and how far through each chapter's pause we are. */
  target = 0;
  holds: number[] = new Array(LAST + 1).fill(0);
  mode: Mode = "home";
  calm = false;
  onReady?: () => void;

  private t = 0;
  private hold: number[] = new Array(LAST + 1).fill(0);
  private wCase = 0;
  private wIndex = 0;
  private time = 0;
  private startedAt = -1;
  /** The opening starts under water; false once there is no opening to play */
  private diver = true;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(35, 1, 0.3, 3000);
  private day = new Daylight();
  private sky: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private sea: Reflector;
  private seaU: Record<string, THREE.IUniform>;
  private ceiling: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private motes: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private fog = new THREE.Fog("#ffffff", 70, 420);
  private key = new THREE.DirectionalLight("#fff", 2);
  private front = new THREE.DirectionalLight("#fff", 1);
  private hemi = new THREE.HemisphereLight("#fff", "#244", 1);
  private monuments: Monument[];
  /** How far down the coast the last project stands. Everything after it is placed from here. */
  private coastEnd = 0;
  private letters: THREE.Object3D[] = [];
  private letterHome: number[] = [];
  private lands: THREE.Object3D[] = [];
  private lettersGroup?: THREE.Object3D;
  private boat = new THREE.Group();
  private boatPos = new THREE.Vector2(-9, 16);
  private boatHeading = 0.6;
  private boatSpeed = 0;
  private lampLight = new THREE.PointLight("#ff9d4a", 0, 26, 1.6);
  private lampGlow: THREE.Sprite;
  private turtle = new THREE.Group();
  private flippers: Record<string, THREE.Object3D> = {};
  private fish: THREE.InstancedMesh;
  private dummy = new THREE.Object3D();
  private ripples = Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, -99, 0));
  private rippleAt = 0;
  private lastRipple = new THREE.Vector2(1e4, 1e4);
  private splashAt = 0;
  private pointer = new THREE.Vector2();
  private sway = new THREE.Vector2();
  private ray = new THREE.Raycaster();
  private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private W = 1;
  private H = 1;
  private dpr = 1;
  private slow = 0;
  private portrait = false;
  private blur = 0;

  constructor(private canvas: HTMLCanvasElement, projects: SceneProject[]) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.scene.fog = this.fog;
    this.scene.add(this.key, this.front, this.hemi, this.key.target, this.front.target);

    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(1400, 48, 32),
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uHorizon: { value: this.day.horizon },
          uMid: { value: this.day.mid },
          uZenith: { value: this.day.zenith },
          uSunCol: { value: this.day.sun },
          uSunDir: { value: this.day.dir },
          uSize: { value: 0.05 },
          uStars: { value: 0 },
          uTime: { value: 0 },
          uUnder: { value: 0 },
          uDepth: { value: 0 },
        },
      }),
    );
    this.sky.renderOrder = -10;
    this.scene.add(this.sky);

    this.sea = new Reflector(new THREE.PlaneGeometry(2600, 2600), {
      textureWidth: 1024,
      textureHeight: 512,
      clipBias: 0.002,
      multisample: 0,
      shader: {
        name: "Sea",
        vertexShader: seaVertex,
        fragmentShader: seaFragment,
        uniforms: {
          tDiffuse: { value: null },
          color: { value: null },
          textureMatrix: { value: null },
          uHorizon: { value: new THREE.Color() },
          uSunCol: { value: new THREE.Color() },
          uSunDir: { value: new THREE.Vector3() },
          uSea: { value: new THREE.Color() },
          uTime: { value: 0 },
          uNight: { value: 0 },
          uKey: { value: 1 },
          uRipple: { value: [] },
          uBoat: { value: new THREE.Vector4() },
        },
      },
    });
    this.sea.rotation.x = -Math.PI / 2;
    this.seaU = (this.sea.material as THREE.ShaderMaterial).uniforms;
    // The reflector clones its uniforms, so point them back at the live values
    this.seaU.uHorizon.value = this.day.horizon;
    this.seaU.uSunCol.value = this.day.sun;
    this.seaU.uSunDir.value = this.day.dir;
    this.seaU.uSea.value = this.day.sea;
    this.seaU.uRipple.value = this.ripples;
    this.scene.add(this.sea);

    this.ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(260, 260),
      new THREE.ShaderMaterial({
        vertexShader: `varying vec3 vWorld;void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`,
        fragmentShader: ceilingFragment,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: { uTime: { value: 0 }, uDepth: { value: 0 } },
      }),
    );
    this.ceiling.rotation.x = Math.PI / 2;
    this.scene.add(this.ceiling);

    const count = 420;
    const pos = new Float32Array(count * 3).map(() => Math.random() * 46);
    const seed = new Float32Array(count).map(() => Math.random());
    const mg = new THREE.BufferGeometry();
    mg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    mg.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
    this.motes = new THREE.Points(
      mg,
      new THREE.ShaderMaterial({
        vertexShader: moteVertex,
        fragmentShader: moteFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uScale: { value: 40 }, uCam: { value: this.camera.position } },
      }),
    );
    this.motes.frustumCulled = false;
    this.scene.add(this.motes);

    this.fish = this.makeFish(110);
    this.scene.add(this.fish);
    this.lampGlow = this.makeGlow();
    this.boat.add(this.lampLight, this.lampGlow);
    this.scene.add(this.boat, this.turtle);

    const aniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.coastEnd = placeZ(projects.length - 1);
    this.monuments = projects.map((p, n) => {
      const m = buildMonument(p, aniso);
      m.group.position.set(sideOf(n) * (m.width / 2 + 2.8), 0, placeZ(n));
      m.group.visible = false;
      this.scene.add(m.group);
      return m;
    });
  }

  async load(onProgress: (k: number) => void) {
    const loader = new GLTFLoader();
    const names = ["letters", "oruwa", "palm", "headland", "turtle"];
    let done = 0;
    const [letters, oruwa, palm, headland, turtle] = await Promise.all(
      names.map((n) =>
        loader.loadAsync(`/models/${n}.glb`).then((g) => {
          onProgress(++done / names.length);
          return g.scene;
        }),
      ),
    );

    const ink = new THREE.MeshStandardMaterial({ color: "#1b5e70", roughness: 0.42, metalness: 0.05 });
    letters.traverse((o) => {
      if (/^Letter\d/.test(o.name)) {
        this.letters.push(o);
        this.letterHome.push(o.position.x);
      }
      if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = ink;
    });
    this.lettersGroup = letters;
    this.scene.add(letters);

    this.boat.add(oruwa);
    oruwa.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && o.name.startsWith("sail")) {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.emissive.set("#7a2408");
        mat.emissiveIntensity = 0.35;
      }
      if (m.isMesh && o.name.startsWith("lantern")) m.material = new THREE.MeshBasicMaterial({ color: "#ffd9a0" });
    });

    const end = this.coastEnd;
    const spots: [number, number, number, number][] = [
      [78, -96, 1, 0.1],
      [-150, -330, 1.7, 2.6],
      [150, -520, 1.8, 0.4],
      [-46, end - 224, 0.9, 2.9],
      [120, end - 302, 1.6, 0.2],
    ];
    for (const [x, z, s, r] of spots) {
      const land = headland.clone();
      land.position.set(x, 0, z);
      land.scale.setScalar(s);
      land.rotation.y = r;
      this.scene.add(land);
      this.lands.push(land);
      for (let i = 0; i < 11; i++) {
        const p = palm.clone();
        const a = i * 1.93 + x;
        p.position.set(-34 + i * 5 + Math.sin(a) * 1.6, 4.6 - Math.abs(i - 4) * 0.55, Math.cos(a * 1.7) * 3 + (i < 4 ? 3 : 0));
        p.rotation.y = a * 2.4;
        p.scale.setScalar(0.72 + 0.32 * Math.abs(Math.sin(a * 3.1)));
        land.add(p);
      }
    }

    turtle.traverse((o) => {
      if (o.name.startsWith("flipper")) this.flippers[o.name] = o;
    });
    this.turtle.add(turtle);
    this.turtle.scale.setScalar(2.1);

    this.resize();
    this.renderer.compile(this.scene, this.camera);
  }

  /** Plays the opening: the letters lift out of the water. */
  start(surfaced = false) {
    if (this.startedAt >= 0) return;
    this.startedAt = this.time;
    if (surfaced) this.diver = false;
  }

  jump() {
    this.t = this.target;
    this.hold = [...this.holds];
    this.wCase = this.mode === "case" ? 1 : 0;
    this.wIndex = this.mode === "index" ? 1 : 0;
    const b = this.boatGoal();
    // Already in its place behind the letters when the camera comes up
    if (this.t < 0.5) this.boatPos.set(b.x, b.z);
    else this.boatPos.set(b.x, b.z + 14);
  }

  resize() {
    this.W = window.innerWidth;
    this.H = this.canvas.clientHeight || window.innerHeight;
    this.portrait = this.W / this.H < 1;
    if (!this.slow) this.dpr = Math.min(window.devicePixelRatio || 1, this.portrait ? 1.6 : 1.75);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.W, this.H, false);
    this.camera.fov = this.portrait ? 50 : 35;
    this.camera.aspect = this.W / this.H;
    const k = this.portrait ? 0.9 : 0.62;
    this.sea.getRenderTarget().setSize(Math.round(this.W * k), Math.round(this.H * k));
    this.motes.material.uniforms.uScale.value = 26 * this.dpr;
  }

  point(x: number, y: number, press = false) {
    this.pointer.set((x / this.W) * 2 - 1, -(y / this.H) * 2 + 1);
    if (this.camera.position.y < 0.2) return;
    this.ray.setFromCamera(this.pointer, this.camera);
    const hit = this.ray.ray.intersectPlane(this.plane, new THREE.Vector3());
    if (!hit || hit.distanceTo(this.camera.position) > 90) return;
    const at = new THREE.Vector2(hit.x, hit.z);
    if (!press && at.distanceTo(this.lastRipple) < 1.5) return;
    this.lastRipple.copy(at);
    this.ripple(hit.x, hit.z, press ? 1.5 : 0.5);
  }

  private ripple(x: number, z: number, power: number) {
    this.ripples[this.rippleAt].set(x, z, this.time, power);
    this.rippleAt = (this.rippleAt + 1) % this.ripples.length;
  }

  private pose(i: number): Pose {
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const halfW = tan * this.camera.aspect;
    const p = this.portrait;
    if (i === 0) return { x: 0, y: EYE, z: 33.4 / (2 * halfW * (p ? 0.93 : 0.8)), sx: 0, hy: p ? 0.79 : 0.8 };
    if (i === 1) return { x: 0, y: EYE, z: -14, sx: 0, hy: p ? 0.86 : 0.84 };
    if (i >= FIRST && i < FIRST + this.monuments.length) {
      const n = i - FIRST;
      const m = this.monuments[n];
      const side = sideOf(n);
      const fit = (fh: number, fw: number) => Math.max(m.height / (2 * tan * fh), m.width / (2 * halfW * fw));
      const home = fit(p ? 0.42 : 0.58, p ? 0.88 : 0.5);
      const index = fit(p ? 0.26 : 0.5, p ? 0.6 : 0.42);
      const cased = fit(p ? 0.42 : 0.5, p ? 0.88 : 0.6);
      const d = lerp(lerp(home, index, this.wIndex), cased, this.wCase);
      const natural = (Math.abs(m.group.position.x) * side) / (2 * halfW * d);
      const at = lerp(lerp(p ? 0 : side * 0.225, p ? 0 : 0.225, this.wIndex), 0, this.wCase);
      const hy = lerp(lerp(p ? 0.87 : 0.78, p ? 0.92 : 0.8, this.wIndex), p ? 0.9 : 0.9, this.wCase);
      return { x: 0, y: EYE, z: placeZ(n) + d, sx: at - natural, hy };
    }
    const end = this.coastEnd + 26;
    if (i === DIVE) return { x: 0, y: -8, z: end, sx: 0, hy: 0.5 };
    if (i === DIVE + 1) return { x: 0, y: -27, z: end - 4, sx: 0, hy: 0.5 };
    return { x: 0, y: 1.6, z: this.coastEnd - 142, sx: 0, hy: p ? 0.9 : 0.84 };
  }

  private boatGoal() {
    const i = clamp(Math.round(this.t), 0, LAST);
    const p = this.portrait;
    if (i === 0) return { x: p ? 13 : 15, z: p ? -14 : -13, s: p ? 1.8 : 1.05, h: -0.6 };
    if (i === 1) return { x: p ? -3 : -12, z: p ? -44 : -54, s: 0.9, h: 0.35 };
    if (i < DIVE) {
      const n = i - FIRST;
      if (this.mode === "index") return { x: this.monuments[n].group.position.x - (p ? 5 : 15), z: placeZ(n) - 46, s: 0.6, h: 0.75 };
      const side = p ? 0.42 : sideOf(n);
      return { x: -side * (p ? 5 : 7.5) * (1 - this.wCase * 0.1), z: placeZ(n) + (p ? 9 : 2), s: p ? 0.6 : 0.5, h: side * 0.75 };
    }
    if (i < LAST) return { x: 0, z: this.coastEnd - 70, s: 0.6, h: 0 };
    return { x: p ? 1 : 1.2, z: this.coastEnd - (p ? 178 : 170), s: 0.8, h: -0.8 };
  }

  frame(dt: number) {
    dt = Math.min(dt, 0.05);
    const still = this.calm;
    this.time += still ? dt * 0.25 : dt;
    const time = this.time;

    // Follow the scroll with a little weight
    const goal = still ? Math.round(this.target) : this.target;
    this.t = still ? goal : damp(this.t, goal, 5.5, dt);
    if (Math.abs(this.t - goal) < 0.0004) this.t = goal;
    for (let i = 0; i <= LAST; i++) this.hold[i] = still ? 0 : damp(this.hold[i], this.holds[i], 6, dt);
    this.wCase = still ? (this.mode === "case" ? 1 : 0) : damp(this.wCase, this.mode === "case" ? 1 : 0, 3.6, dt);
    this.wIndex = still ? (this.mode === "index" ? 1 : 0) : damp(this.wIndex, this.mode === "index" ? 1 : 0, 3.6, dt);
    const t = clamp(this.t, 0, LAST);
    const dive = t - DIVE;

    // Camera
    const i = Math.min(LAST - 1, Math.floor(t));
    const k = THREE.MathUtils.smootherstep(t - i, 0, 1);
    const a = this.pose(i);
    const b = this.pose(i + 1);
    const cam = this.camera;
    this.sway.x = damp(this.sway.x, still ? 0 : this.pointer.x, 2.4, dt);
    this.sway.y = damp(this.sway.y, still ? 0 : this.pointer.y, 2.4, dt);
    cam.position.set(
      lerp(a.x, b.x, k) + this.sway.x * 0.7,
      lerp(a.y, b.y, k),
      lerp(a.z, b.z, k) - this.hold[1] * 9 * (t < 2 ? 1 - smoothstep(t, 1, 2) : 0),
    );
    if (t > DIVE - 1) cam.position.y -= this.hold[DIVE] * 11 * (1 - smoothstep(dive, 0, 1)) * smoothstep(dive, -0.5, 0);
    if (cam.position.y > 0.2) cam.position.y += this.sway.y * 0.18 + Math.sin(time * 0.7) * 0.05;
    // The opening: up from the deep, through the surface, once
    if (this.diver && !still && this.mode === "home" && t < 0.6) {
      const k = this.startedAt < 0 ? 0 : clamp((time - this.startedAt) / 2.5, 0, 1);
      // Fast through the waterline, a little too high, then settling at eye level
      const a = 2 * k;
      const b = a - 2;
      const rise = k < 0.5 ? (a * a * (2.5 * a - 1.5)) / 2 : (b * b * (2.5 * b + 1.5) + 2) / 2;
      cam.position.y -= (1 - rise) * 17 * (1 - smoothstep(t, 0.1, 0.6));
    }
    const settle = this.startedAt < 0 ? 0 : expoOut((time - this.startedAt) / 2.6);
    if (t < 1) cam.position.z += (1 - settle) * 16;
    cam.rotation.set(0, -this.sway.x * 0.012, Math.sin(time * 0.45) * 0.0035 * (still ? 0 : 1));
    const sx = lerp(a.sx, b.sx, k);
    const hy = lerp(a.hy, b.hy, k);
    cam.setViewOffset(this.W, this.H, -sx * this.W, -(hy - 0.5) * this.H, this.W, this.H);
    cam.updateMatrixWorld();

    const under = cam.position.y < 0;
    const depth = smoothstep(-cam.position.y, 6, 30);

    // Light
    const day = this.day;
    day.set(t, this.portrait ? 0.5 : 0);
    const su = this.sky.material.uniforms;
    su.uSize.value = day.size;
    su.uStars.value = day.stars;
    su.uTime.value = time;
    su.uUnder.value = under ? 1 : 0;
    su.uDepth.value = depth;
    this.sky.position.copy(cam.position);
    if (under) {
      this.fog.color.setRGB(lerp(0.022, 0.006, depth), lerp(0.17, 0.052, depth), lerp(0.21, 0.08, depth));
      this.fog.near = 5;
      this.fog.far = 62;
      this.key.color.set("#b9fff0");
      this.key.position.copy(cam.position).add(new THREE.Vector3(3, 14, 4));
      this.key.intensity = lerp(3, 1.6, depth);
      this.hemi.color.set("#6fd2cf");
      this.hemi.intensity = lerp(1.6, 0.9, depth);
      this.front.intensity = 0.7;
      this.front.color.set("#bff5ea");
    } else {
      this.fog.color.copy(day.horizon).lerp(day.mid, 0.35);
      this.fog.near = 90;
      this.fog.far = 560;
      this.key.color.copy(day.sun);
      this.key.position.copy(cam.position).addScaledVector(day.dir, 60).add(new THREE.Vector3(0, 12, 0));
      this.key.intensity = day.key;
      this.hemi.color.copy(day.zenith).lerp(day.horizon, 0.3);
      this.hemi.intensity = day.fill;
      this.front.intensity = day.fill * 0.75;
      this.front.color.copy(day.mid);
    }
    this.key.target.position.copy(cam.position).add(new THREE.Vector3(0, 0, -30));
    this.front.position.copy(cam.position).add(new THREE.Vector3(-14, 9, 12));
    this.front.target.position.copy(this.key.target.position);

    // Sea
    this.sea.visible = !under;
    this.sea.position.set(cam.position.x, 0, cam.position.z - 400);
    this.seaU.uTime.value = time;
    this.seaU.uNight.value = smoothstep(dive, -0.6, 1.4);
    this.seaU.uKey.value = clamp(day.dir.y * 14 + 0.4, 0, 1);
    this.ceiling.visible = under;
    this.ceiling.position.set(cam.position.x, 0, cam.position.z - 60);
    this.ceiling.material.uniforms.uTime.value = time;
    this.ceiling.material.uniforms.uDepth.value = depth;
    this.motes.visible = under;
    for (const l of this.lands) l.visible = !under;
    this.motes.material.uniforms.uTime.value = time;

    this.frameLetters(t, time);
    this.frameMonuments(t, time, still);
    this.frameBoat(t, time, dt, still);
    this.frameLife(t, time, under);

    // A breath of blur as the lens crosses the waterline
    const w = Math.exp(-Math.pow(cam.position.y / 0.75, 2));
    const blur = w > 0.03 && !still ? Math.round(w * 26) : 0;
    if (blur !== this.blur) {
      this.blur = blur;
      this.canvas.style.filter = blur ? `blur(${blur}px) brightness(${1 + w * 0.15})` : "";
      // Slightly larger, so the blurred edge stays off screen
      this.canvas.style.transform = blur ? `scale(${1 + w * 0.09})` : "";
    }

    this.renderer.render(this.scene, cam);
    this.adapt(dt);
  }

  /** Chapter position after easing, for anything on the page that follows the light. */
  get now() {
    return this.t;
  }

  private frameLetters(t: number, time: number) {
    if (!this.lettersGroup) return;
    const show = t < 1.02;
    this.lettersGroup.visible = show;
    if (!show) return;
    const gate = smoothstep(t, 0.04, 0.62);
    const tall = this.portrait ? clamp((this.H / this.W) * 0.97, 1.3, 2.1) : 1;
    this.letters.forEach((l, n) => {
      const since = this.startedAt < 0 ? 0 : time - this.startedAt - (this.diver ? 1.3 : 0.15) - n * 0.08 + (this.calm ? 9 : 0);
      const up = expoOut(since / 1.9);
      const x = this.letterHome[n];
      l.position.x = x + Math.sign(x + 0.4) * gate * gate * 13;
      l.position.y = -0.22 - (1 - up) * 9.5 * tall + Math.sin(time * 0.9 + n * 0.9) * 0.07;
      l.rotation.z = Math.sin(time * 0.6 + n * 1.4) * 0.006;
      l.rotation.y = Math.sign(x + 0.4) * gate * -0.5;
      l.scale.y = tall;
      if (since > 0 && since < 1 && time > this.splashAt) {
        this.splashAt = time + 0.07;
        this.ripple(l.position.x + (Math.random() - 0.5) * 5, 0.9, 0.9);
      }
    });
  }

  private frameMonuments(t: number, time: number, still: boolean) {
    const dive = t - DIVE;
    this.monuments.forEach((m, n) => {
      const c = n + FIRST;
      const near = t > c - 0.8 && t < c + 0.75;
      if (t > c - 1.7 && t < c + 1.7) m.load();
      m.group.visible = near;
      const facing = near && t > c - 0.35 && !this.calm;
      if (facing !== m.playing) m.play(facing);
      if (!near) return;
      const rise = still ? 1 : smoothstep(t, c - 0.66, c - 0.08);
      const eased = 1 - Math.pow(1 - rise, 2.2);
      const side = sideOf(n);
      const h = this.hold[c];
      m.group.position.y = -(1 - eased) * (m.height + 2.5) + Math.sin(time * 0.6 + n) * 0.05;
      const turn = (1 - eased) * 0.75 + 0.1 - h * 0.16;
      m.group.rotation.y = -side * turn * (1 - this.wCase * 0.85) + this.sway.x * 0.05;
      m.group.rotation.z = Math.sin(time * 0.5 + n) * 0.004;
      if (rise > 0.02 && rise < 0.97 && time > this.splashAt) {
        this.splashAt = time + 0.12;
        this.ripple(m.group.position.x + (Math.random() - 0.5) * m.width, m.group.position.z + 0.8, 1.1);
      }
      const swap = m.film ? m.film() : m.materials.length > 1 ? 0 : THREE.MathUtils.smootherstep(h, 0.42, 0.72) * (1 - this.wCase);
      for (const mat of m.materials) {
        mat.uniforms.uMix.value = swap;
        mat.uniforms.uFogCol.value = this.fog.color;
        mat.uniforms.uNear.value = this.fog.near;
        mat.uniforms.uFar.value = this.fog.far;
        mat.uniforms.uLight.value = lerp(1, 0.86, smoothstep(dive, -2, -0.6));
      }
    });
  }

  private frameBoat(t: number, time: number, dt: number, still: boolean) {
    const dive = t - DIVE;
    const g = this.boatGoal();
    const px = this.boatPos.x;
    const pz = this.boatPos.y;
    const ease = still ? 60 : 1.5;
    this.boatPos.x = damp(px, g.x, ease, dt);
    this.boatPos.y = damp(pz, g.z, ease, dt);
    const vx = (this.boatPos.x - px) / Math.max(dt, 0.001);
    const vz = (this.boatPos.y - pz) / Math.max(dt, 0.001);
    const speed = Math.hypot(vx, vz);
    // Under way it points where it is going; at rest it turns side-on to show the sail
    const course = Math.atan2(-vx, -vz);
    const want = speed > 1.5 && vz < 0 ? lerp(g.h, course, smoothstep(speed, 1.5, 7)) : g.h;
    this.boatHeading = damp(this.boatHeading, want, 2, dt);
    this.boatSpeed = damp(this.boatSpeed, clamp(speed / 9, 0.12, 1), 3, dt);
    this.boat.visible = dive < -0.4 || dive > 1.3;
    const s = g.s;
    this.boat.scale.setScalar(damp(this.boat.scale.x === 1 ? s : this.boat.scale.x, s, 2, dt));
    this.boat.position.set(this.boatPos.x, -0.16 + Math.sin(time * 1.1) * 0.06, this.boatPos.y);
    this.boat.rotation.set(Math.sin(time * 0.9) * 0.02 + this.boatSpeed * 0.02, this.boatHeading, Math.sin(time * 0.75 + 1) * 0.035);
    const lamp = smoothstep(dive, -1.4, -0.4);
    this.lampLight.position.set(0, 1.9, 3.9);
    this.lampLight.intensity = lamp * (46 + Math.sin(time * 9) * 2);
    this.lampGlow.position.set(0, 1.72, 3.9);
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = lamp * 0.95;
    this.seaU.uBoat.value.set(this.boatPos.x, this.boatPos.y, this.boatHeading, this.boat.visible ? this.boatSpeed : 0);
  }

  private frameLife(t: number, time: number, under: boolean) {
    const dive = t - DIVE;
    this.turtle.visible = under;
    this.fish.visible = under;
    if (!under) return;
    const cam = this.camera.position;
    const p = this.portrait;
    const enter = smoothstep(dive, -0.65, 0.05);
    const leave = smoothstep(dive, 0.1, 0.75);
    const x = lerp(lerp(p ? 9 : 15, p ? 3 : 5.6, enter), -13, leave) + Math.sin(time * 0.23) * 0.6;
    const y = lerp(lerp(-5, p ? 4.6 : 0.4, enter), 5.5, leave) + Math.sin(time * 0.4) * 0.35;
    this.turtle.position.set(cam.x + x, cam.y + y - this.hold[DIVE] * 0.6, cam.z - (p ? 21 : 12.5) - leave * 8);
    this.turtle.rotation.set(0.62 + Math.sin(time * 0.4) * 0.06, 0.75 + leave * 0.5 + Math.sin(time * 0.23) * 0.12, -0.12 + Math.sin(time * 0.31) * 0.08);
    const beat = Math.sin(time * 1.5);
    const lag = Math.sin(time * 1.5 - 0.9);
    const { flipperFL: fl, flipperFR: fr, flipperBL: bl, flipperBR: br } = this.flippers;
    fl?.rotation.set(lag * 0.35, lag * 0.22, beat * 0.62);
    fr?.rotation.set(lag * 0.35, -lag * 0.22, -beat * 0.62);
    bl?.rotation.set(0, Math.sin(time * 0.9) * 0.2, -lag * 0.18);
    br?.rotation.set(0, Math.sin(time * 0.9 + 1) * 0.2, lag * 0.18);

    const n = this.fish.count;
    const cx = cam.x + lerp(-9, p ? 0 : 11, smoothstep(dive, 0.2, 1)) + this.sway.x * 2.5;
    const cy = cam.y + lerp(5, p ? 5 : 6, smoothstep(dive, 0.2, 1)) + this.sway.y * 1.6;
    const cz = cam.z - lerp(44, 32, smoothstep(dive, 0.2, 1));
    for (let i = 0; i < n; i++) {
      const s = (i * 0.61803) % 1;
      const s2 = (i * 0.7548) % 1;
      const r = 5.5 + s * 6.5;
      const w = time * (0.34 - s * 0.12) + s2 * 6.283;
      const d = this.dummy;
      d.position.set(cx + Math.cos(w) * r * 1.3, cy + Math.sin(w * 1.7 + s * 9) * 1.2 + (s2 - 0.5) * 5.5, cz + Math.sin(w) * r * 0.8);
      d.rotation.set(0, -w - Math.PI + Math.sin(time * 7 + i) * 0.13, 0);
      d.scale.setScalar(0.5 + s2 * 0.45);
      d.updateMatrix();
      this.fish.setMatrixAt(i, d.matrix);
    }
    this.fish.instanceMatrix.needsUpdate = true;
  }

  private makeFish(count: number) {
    // Body tapers to a tail; nose points down -z
    const v = [0, 0, -0.75, 0.13, 0, -0.2, 0, 0.27, -0.12, -0.13, 0, -0.2, 0, -0.23, -0.12, 0, 0, 0.55, 0, 0.26, 0.9, 0, -0.26, 0.9];
    const f = [0, 2, 1, 0, 3, 2, 0, 1, 4, 0, 4, 3, 1, 2, 5, 2, 3, 5, 1, 5, 4, 3, 4, 5, 5, 6, 7];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(f);
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    const m = new THREE.InstancedMesh(
      flat,
      new THREE.MeshStandardMaterial({ color: "#d3e4dc", roughness: 0.28, metalness: 0.55, side: THREE.DoubleSide }),
      count,
    );
    m.frustumCulled = false;
    return m;
  }

  private makeGlow() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,226,170,1)");
    g.addColorStop(0.12, "rgba(255,180,90,.55)");
    g.addColorStop(1, "rgba(255,130,40,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: 0 }),
    );
    s.scale.setScalar(5);
    return s;
  }

  private slowFrames = 0;
  /** Drops resolution in steps if this computer can't keep up. */
  private adapt(dt: number) {
    this.slowFrames = clamp(this.slowFrames + (dt > 0.024 ? 1 : -1.5), 0, 70);
    if (this.slowFrames >= 60 && this.slow < 3) {
      this.slow++;
      this.slowFrames = 0;
      this.dpr = Math.max(0.8, this.dpr * 0.78);
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(this.W, this.H, false);
    }
  }

  dispose() {
    this.renderer.dispose();
    this.sea.dispose();
  }
}
