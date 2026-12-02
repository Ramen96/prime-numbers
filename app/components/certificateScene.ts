// The 3D view of a certificate chain (CertificateExplorer.tsx; CLAUDE.md, After
// completion 3f), the only module that imports three.js, so the page loads it on
// its own and only when the view is on screen.
//
// What it shows, and what's only a picture:
// - The constellation: one star per number in the chain, in order (across), each as
//   high as its digit count (against faint marks at 50, 100, … digits), its size and
//   brightness growing with its digits. Real. The path's winding in depth only makes
//   room between the stars: decorative.
// - Light trails: each from a step's N to its q, the next star. Real; their pulses
//   are decorative.
// - The last star, a different colour: below a(13), proven by Miller–Rabin. Real.
// - An opened star: a holographic torus, what every non-singular elliptic curve is
//   over the complex numbers (the same for every step; Q isn't on it), and beside it
//   a ring of particles for Q's orbit modulo N (q points, not to scale), linked by a
//   trail labelled q to the next star: Q's order is the next number down.
// - The starfield, the nebula, the glow: decorative.
// It draws continuously only while something moves (a flight, an opened star's
// turning torus and drifting ring, unless motion is reduced), and not at all while
// the view is off screen.

import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Raycaster,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { FRAMES_TO_JUDGE, SLOW_FRAME_MS, type SceneQuality } from "@/lib/certificateChart";

export interface SceneStar {
  digits: number;
  /** The final q, proven by Miller–Rabin rather than by a step. */
  last: boolean;
}

export interface SceneLabel {
  key: string;
  text: string;
  point: Vector3;
  side: "left" | "right" | "below" | "above" | "center";
}

export interface SceneOptions {
  reducedMotion: boolean;
  quality: SceneQuality;
  /** Called after every frame, with a function from a point in the scene to the canvas's pixels (for HTML labels). */
  onRender?: (project: (point: Vector3) => { x: number; y: number }) => void;
  /** Full quality turned out too slow here, and the view went light for good. */
  onQualityChange?: (quality: SceneQuality) => void;
}

export type SceneView = "chain" | "step";

// ── layout: across, the place in the chain; up, the digits (both real); depth, a decorative winding ──
const CHAIN_HALF_WIDTH = 6;
const CHAIN_HEIGHT = 4;
const WINDING_DEPTH = 1.4;
const FLIGHT_MS = 1400;

const STAR_COLOUR = new Color("#cfe6ff");
const LAST_STAR_COLOUR = new Color("#ffb35c");
const TRAIL_COLOUR = new Color("#7fb8ff");
const HOLOGRAM_COLOUR = new Color("#5ff2ff");
const ORBIT_COLOUR = new Color("#bdf8ff");
const IDENTITY_COLOUR = new Color("#ffb35c");
const SPACE_COLOUR = new Color("#03050b");

/** Same numbers every time: the background never changes between visits. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A soft round glow, drawn once, for the stars' halos and the ring's particles. */
function glowTexture(): CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.25, "rgba(255,255,255,0.45)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  return new CanvasTexture(canvas);
}

/** A light trail: brighter where a pulse passes, running from N towards q (time 0 holds it still). */
function trailMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { time: { value: 0 }, colour: { value: TRAIL_COLOUR.clone() } },
    vertexShader: `
      attribute float along;
      varying float vAlong;
      void main() {
        vAlong = along;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float time;
      uniform vec3 colour;
      varying float vAlong;
      void main() {
        float pulse = time > 0.0 ? pow(max(0.0, 1.0 - abs(fract(vAlong - time * 0.35) - 0.5) * 6.0), 2.0) : 0.0;
        gl_FragColor = vec4(colour * (0.55 + 1.6 * pulse), 0.75);
      }`,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
}

/** The faint nebula on a sphere far away: layered noise in two colours (full quality only). */
function nebulaMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vDirection;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float noise(vec3 p) {
        vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      float fbm(vec3 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
      void main() {
        float cloud = smoothstep(0.45, 0.85, fbm(vDirection * 2.6));
        float wisps = smoothstep(0.55, 0.9, fbm(vDirection * 5.1 + 3.0));
        vec3 colour = mix(vec3(0.16, 0.05, 0.28), vec3(0.02, 0.18, 0.26), wisps) * (cloud * 0.55 + wisps * 0.25);
        gl_FragColor = vec4(colour, 1.0);
      }`,
  });
}

export class CertificateScene {
  readonly #renderer: WebGLRenderer;
  readonly #scene = new Scene();
  readonly #camera = new PerspectiveCamera(42, 2, 0.05, 400);
  readonly #options: SceneOptions;
  readonly #constellation = new Group();
  readonly #stars: Mesh[] = [];
  readonly #halos: Sprite[] = [];
  readonly #trail: ShaderMaterial;
  readonly #hologram = new Group();
  readonly #torus: LineSegments;
  readonly #ring: Points;
  readonly #ringMarks: { identity: Mesh; q: Mesh };
  readonly #link: Line;
  readonly #selection: Sprite;
  readonly #background = new Group();
  readonly #digitAxisTop: number;
  readonly #positions: Vector3[];
  readonly #disposables: { dispose(): void }[] = [];
  #composer: EffectComposer | null = null;
  #quality: SceneQuality;
  #view: SceneView = "chain";
  #selected = 0;
  #zoom = 1;
  #turn = { x: 0.9, y: 0.3 };
  #visible = true;
  #frame: number | null = null;
  #flight: { from: Vector3; to: Vector3; lookFrom: Vector3; lookTo: Vector3; start: number; done: () => void } | null = null;
  #lookAt = new Vector3();
  #startTime = performance.now();
  #judging = { frames: 0, totalMs: 0, last: 0 };

  constructor(canvas: HTMLCanvasElement, stars: readonly SceneStar[], digitAxisTop: number, options: SceneOptions) {
    this.#options = options;
    this.#quality = options.quality;
    this.#digitAxisTop = digitAxisTop;
    this.#renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.#renderer.setClearColor(SPACE_COLOUR, 1);
    this.#scene.background = SPACE_COLOUR;

    const glow = glowTexture();
    this.#disposables.push(glow);

    // ── the background: stars far away, and a faint nebula (decorative) ──
    const random = seededRandom(607);
    const backgroundStars = this.#quality === "full" ? 1500 : 400;
    const positions = new Float32Array(backgroundStars * 3);
    const colours = new Float32Array(backgroundStars * 3);
    for (let index = 0; index < backgroundStars; index++) {
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      const radius = 90 + random() * 40;
      positions.set([radius * Math.sin(phi) * Math.cos(theta), radius * Math.cos(phi), radius * Math.sin(phi) * Math.sin(theta)], index * 3);
      const warmth = random();
      const brightness = 0.2 + random() * 0.45; // below the bloom's threshold: background stars never glow
      colours.set([brightness * (0.8 + 0.2 * warmth), brightness * 0.9, brightness * (1 - 0.15 * warmth)], index * 3);
    }
    const fieldGeometry = new BufferGeometry();
    fieldGeometry.setAttribute("position", new BufferAttribute(positions, 3));
    fieldGeometry.setAttribute("color", new BufferAttribute(colours, 3));
    const fieldMaterial = new PointsMaterial({ size: 2.4, sizeAttenuation: false, map: glow, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false });
    this.#background.add(new Points(fieldGeometry, fieldMaterial));
    this.#disposables.push(fieldGeometry, fieldMaterial);
    if (this.#quality === "full") {
      const nebulaGeometry = new SphereGeometry(150, 48, 32);
      const nebula = nebulaMaterial();
      this.#background.add(new Mesh(nebulaGeometry, nebula));
      this.#disposables.push(nebulaGeometry, nebula);
    }
    this.#scene.add(this.#background);

    // ── the constellation: real order, real height, real size; the depth winding is decorative ──
    this.#positions = stars.map((star, index) => this.#chainPosition(index, star.digits, stars.length));
    const largest = stars[0].digits;
    stars.forEach((star, index) => {
      const share = star.digits / largest;
      const colour = (star.last ? LAST_STAR_COLOUR : STAR_COLOUR).clone().multiplyScalar(0.75 + 0.75 * share); // brighter with more digits
      const coreGeometry = new SphereGeometry(0.05 + 0.11 * share, 20, 14);
      const coreMaterial = new MeshBasicMaterial({ color: colour, transparent: true });
      const core = new Mesh(coreGeometry, coreMaterial);
      core.position.copy(this.#positions[index]);
      core.userData.index = index;
      this.#stars.push(core);
      this.#constellation.add(core);
      const haloMaterial = new SpriteMaterial({ map: glow, color: colour, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.3 + 0.3 * share });
      const halo = new Sprite(haloMaterial);
      halo.userData.opacity = haloMaterial.opacity;
      halo.scale.setScalar((0.05 + 0.11 * share) * 5);
      halo.position.copy(this.#positions[index]);
      this.#halos.push(halo);
      this.#constellation.add(halo);
      this.#disposables.push(coreGeometry, coreMaterial, haloMaterial);
    });

    // light trails, N to q, each a gentle arc
    this.#trail = trailMaterial();
    this.#disposables.push(this.#trail);
    for (let index = 0; index + 1 < this.#positions.length; index++) {
      const from = this.#positions[index];
      const to = this.#positions[index + 1];
      const middle = from.clone().lerp(to, 0.5).add(new Vector3(0, 0.12, 0.25));
      const points = new CatmullRomCurve3([from, middle, to]).getPoints(32);
      const geometry = new BufferGeometry().setFromPoints(points);
      geometry.setAttribute("along", new Float32BufferAttribute(points.map((_, at) => index + at / (points.length - 1)), 1));
      this.#constellation.add(new Line(geometry, this.#trail));
      this.#disposables.push(geometry);
    }

    // the digit marks behind the chain: faint lines at 50, 100, … digits (labelled in HTML)
    const markMaterial = new LineBasicMaterial({ color: new Color("#2b3a55"), transparent: true, opacity: 0.6 });
    this.#disposables.push(markMaterial);
    for (let digits = 50; digits <= digitAxisTop; digits += 50) {
      const y = this.#heightOf(digits);
      const geometry = new BufferGeometry().setFromPoints([new Vector3(-CHAIN_HALF_WIDTH - 0.4, y, -WINDING_DEPTH - 0.6), new Vector3(CHAIN_HALF_WIDTH + 0.4, y, -WINDING_DEPTH - 0.6)]);
      this.#constellation.add(new Line(geometry, markMaterial));
      this.#disposables.push(geometry);
    }

    // the chosen star's marker: a ring of light around it
    const selectionTexture = this.#selectionTexture();
    const selectionMaterial = new SpriteMaterial({ map: selectionTexture, color: HOLOGRAM_COLOUR, blending: AdditiveBlending, depthWrite: false, transparent: true });
    this.#selection = new Sprite(selectionMaterial);
    this.#disposables.push(selectionMaterial, selectionTexture);
    this.#constellation.add(this.#selection);
    this.#scene.add(this.#constellation);

    // ── an opened star: the holographic torus, and Q's orbit beside it, linked to the next star ──
    const torusGeometry = this.#torusGridGeometry(0.62, 0.25, 36, 14);
    const torusMaterial = new LineBasicMaterial({ color: HOLOGRAM_COLOUR.clone().multiplyScalar(0.9), transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false });
    this.#torus = new LineSegments(torusGeometry, torusMaterial);
    this.#torus.position.set(-1.05, 0, 0);
    this.#hologram.add(this.#torus);
    this.#disposables.push(torusGeometry, torusMaterial);

    const ringCount = 40;
    const ringPositions = new Float32Array(ringCount * 3);
    for (let index = 0; index < ringCount; index++) {
      const angle = Math.PI / 2 - ((index + 1) / (ringCount + 1)) * Math.PI * 2;
      ringPositions.set([Math.cos(angle) * 0.62, Math.sin(angle) * 0.62, 0], index * 3);
    }
    const ringGeometry = new BufferGeometry();
    ringGeometry.setAttribute("position", new BufferAttribute(ringPositions, 3));
    // without bloom (light quality) the particles carry their own glow: brighter and a little bigger
    const light = this.#quality === "light";
    const ringMaterial = new PointsMaterial({ color: ORBIT_COLOUR.clone().multiplyScalar(light ? 2.2 : 0.9), map: glow, size: light ? 0.17 : 0.07, transparent: true, blending: AdditiveBlending, depthWrite: false });
    this.#ring = new Points(ringGeometry, ringMaterial);
    this.#ring.position.set(1.05, 0, 0);
    this.#hologram.add(this.#ring);
    this.#disposables.push(ringGeometry, ringMaterial);
    const markGeometry = new SphereGeometry(0.045, 16, 12);
    const identityMaterial = new MeshBasicMaterial({ color: IDENTITY_COLOUR.clone().multiplyScalar(1.2) });
    const qMaterial = new MeshBasicMaterial({ color: ORBIT_COLOUR.clone().multiplyScalar(1.2) });
    const identity = new Mesh(markGeometry, identityMaterial);
    identity.position.set(1.05, 0.62, 0);
    const firstAngle = Math.PI / 2 - (1 / (ringCount + 1)) * Math.PI * 2;
    const q = new Mesh(markGeometry, qMaterial);
    q.position.set(1.05 + Math.cos(firstAngle) * 0.62, Math.sin(firstAngle) * 0.62, 0);
    this.#hologram.add(identity, q);
    this.#ringMarks = { identity, q };
    this.#disposables.push(markGeometry, identityMaterial, qMaterial);

    // the link: from the ring to the next star down (aimed when a star opens)
    const linkGeometry = new BufferGeometry();
    linkGeometry.setAttribute("position", new BufferAttribute(new Float32Array(33 * 3), 3));
    linkGeometry.setAttribute("along", new Float32BufferAttribute(new Float32Array(33), 1));
    this.#link = new Line(linkGeometry, this.#trail);
    this.#scene.add(this.#link);
    this.#disposables.push(linkGeometry);
    this.#hologram.visible = false;
    this.#link.visible = false;
    this.#scene.add(this.#hologram);

    if (this.#quality === "full") this.#makeComposer();
    this.#placeOverviewCamera();
    this.select(0);
  }

  /** A torus made only of its grid lines, meridians and parallels: the hologram look. */
  #torusGridGeometry(major: number, minor: number, meridians: number, parallels: number): BufferGeometry {
    const vertices: number[] = [];
    const point = (u: number, v: number) => [(major + minor * Math.cos(v)) * Math.cos(u), minor * Math.sin(v), (major + minor * Math.cos(v)) * Math.sin(u)];
    const segments = 48;
    for (let m = 0; m < meridians; m++) {
      const u = (m / meridians) * Math.PI * 2;
      for (let s = 0; s < segments; s++) vertices.push(...point(u, (s / segments) * Math.PI * 2), ...point(u, ((s + 1) / segments) * Math.PI * 2));
    }
    for (let p = 0; p < parallels; p++) {
      const v = (p / parallels) * Math.PI * 2;
      for (let s = 0; s < segments * 2; s++) vertices.push(...point((s / (segments * 2)) * Math.PI * 2, v), ...point(((s + 1) / (segments * 2)) * Math.PI * 2, v));
    }
    return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(vertices, 3));
  }

  #selectionTexture(): CanvasTexture {
    const size = 64;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d")!;
    context.strokeStyle = "rgba(255,255,255,0.9)";
    context.lineWidth = 3;
    context.beginPath();
    context.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2);
    context.stroke();
    return new CanvasTexture(canvas);
  }

  #makeComposer(): void {
    const size = this.#renderer.getSize(new Vector2());
    this.#composer = new EffectComposer(this.#renderer);
    this.#composer.addPass(new RenderPass(this.#scene, this.#camera));
    // a still glow isn't motion, but it's a little softer when motion is reduced
    // only the brightest things glow (stars, trails, the hologram); the threshold keeps the rest crisp
    this.#composer.addPass(new UnrealBloomPass(new Vector2(size.x || 1, size.y || 1), this.#options.reducedMotion ? 0.55 : 0.7, 0.35, 0.62));
    this.#composer.addPass(new OutputPass());
  }

  #heightOf(digits: number): number {
    return (digits / this.#digitAxisTop) * CHAIN_HEIGHT - CHAIN_HEIGHT / 2;
  }

  /** Across: the place in the chain; up: the digits (both real). Depth: a decorative winding. */
  #chainPosition(index: number, digits: number, count: number): Vector3 {
    const along = count === 1 ? 0.5 : index / (count - 1);
    return new Vector3(-CHAIN_HALF_WIDTH + along * 2 * CHAIN_HALF_WIDTH, this.#heightOf(digits), Math.sin(index * 0.85) * WINDING_DEPTH);
  }

  get view(): SceneView {
    return this.#view;
  }

  get selected(): number {
    return this.#selected;
  }

  get quality(): SceneQuality {
    return this.#quality;
  }

  /** Off screen or the tab hidden: stop drawing until it's back. */
  setVisible(visible: boolean): void {
    this.#visible = visible;
    if (visible) {
      this.render();
      if (this.#moving()) this.#requestFrame();
    } else if (this.#frame !== null) {
      cancelAnimationFrame(this.#frame);
      this.#frame = null;
    }
  }

  resize(width: number, height: number): void {
    if (width === 0 || height === 0) return;
    this.#renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.#quality === "full" ? 2 : 1));
    this.#renderer.setSize(width, height, false);
    this.#composer?.setSize(width, height);
    this.#camera.aspect = width / height;
    this.#camera.updateProjectionMatrix();
    if (!this.#flight) {
      if (this.#view === "chain") this.#placeOverviewCamera();
      else this.#placeStepCamera();
    }
    this.render();
  }

  /** Far enough back to see a box of the given half-sizes, given the window's shape. */
  #distanceFor(halfWidth: number, halfHeight: number): number {
    const verticalFov = (this.#camera.fov * Math.PI) / 180;
    const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * this.#camera.aspect);
    return (Math.max(halfWidth / Math.tan(horizontalFov / 2), halfHeight / Math.tan(verticalFov / 2)) * 1.12) / this.#zoom;
  }

  #overviewCamera(): { position: Vector3; target: Vector3 } {
    const distance = this.#distanceFor(CHAIN_HALF_WIDTH + 0.6, CHAIN_HEIGHT / 2 + 0.6);
    // a little above and to one side, so the depth shows
    return { position: new Vector3(distance * 0.18, distance * 0.12, distance), target: new Vector3(0, 0, 0) };
  }

  #stepCamera(): { position: Vector3; target: Vector3 } {
    const centre = this.#hologram.position.clone();
    return { position: centre.clone().add(new Vector3(0, 0.25, this.#distanceFor(1.9, 1.0))), target: centre };
  }

  #placeOverviewCamera(): void {
    const { position, target } = this.#overviewCamera();
    this.#camera.position.copy(position);
    this.#lookAt.copy(target);
    this.#camera.lookAt(target);
  }

  #placeStepCamera(): void {
    const { position, target } = this.#stepCamera();
    this.#camera.position.copy(position);
    this.#lookAt.copy(target);
    this.#camera.lookAt(target);
  }

  select(index: number): void {
    this.#selected = Math.max(0, Math.min(this.#stars.length - 1, index));
    const star = this.#stars[this.#selected];
    this.#selection.position.copy(star.position);
    this.#selection.scale.setScalar((star.geometry as SphereGeometry).parameters.radius * 7);
    this.render();
  }

  /** Opens the chosen step around its star (not the last number: Miller–Rabin proves it, there's no curve). */
  zoomIn(): boolean {
    if (this.#view === "step" || this.#selected === this.#stars.length - 1) return false;
    // the hologram floats above its star and towards the viewer, and the star dims while it's open
    this.#hologram.position.copy(this.#positions[this.#selected]).add(new Vector3(0, 1.5, 2.2));
    this.#dimOpenedStar(true);
    this.#aimLink();
    this.#view = "step";
    this.#hologram.visible = true;
    this.#link.visible = true;
    const { position, target } = this.#stepCamera();
    this.#fly(position, target);
    return true;
  }

  zoomOut(): void {
    if (this.#view === "chain") return;
    this.#view = "chain";
    this.#hologram.visible = false;
    this.#link.visible = false;
    this.#dimOpenedStar(false);
    const { position, target } = this.#overviewCamera();
    this.#fly(position, target);
  }

  /**
   * While a star is open, the rest of the constellation steps back: every star dims
   * except the next one down, q, which the marker moves to. Closing puts it all back.
   */
  #dimOpenedStar(open: boolean): void {
    const next = this.#selected + 1;
    this.#stars.forEach((core, index) => {
      const keep = !open || index === next;
      (core.material as MeshBasicMaterial).opacity = keep ? 1 : 0.18;
      const halo = this.#halos[index].material as SpriteMaterial;
      halo.opacity = keep ? (this.#halos[index].userData.opacity as number) : 0.05;
    });
    const marked = open ? this.#stars[next] : this.#stars[this.#selected];
    this.#selection.position.copy(marked.position);
    this.#selection.scale.setScalar((marked.geometry as SphereGeometry).parameters.radius * 7);
  }

  /** The trail from the ring (Q's orbit) to the next star down: Q's order q is that number. */
  #aimLink(): void {
    const from = this.#hologram.position.clone().add(new Vector3(1.05, -0.62, 0));
    const to = this.#positions[this.#selected + 1];
    const middle = from.clone().lerp(to, 0.5).add(new Vector3(0.3, -0.2, 0));
    const points = new CatmullRomCurve3([from, middle, to]).getPoints(32);
    const geometry = this.#link.geometry;
    const position = geometry.getAttribute("position") as BufferAttribute;
    const along = geometry.getAttribute("along") as BufferAttribute;
    points.forEach((point, index) => {
      position.setXYZ(index, point.x, point.y, point.z);
      along.setX(index, index / (points.length - 1));
    });
    position.needsUpdate = true;
    along.needsUpdate = true;
    geometry.computeBoundingSphere();
  }

  /** Closer or further (a pinch or the wheel, full window only), within 0.6 to 3 times the fitted view. */
  zoomBy(factor: number): void {
    this.#zoom = Math.min(3, Math.max(0.6, this.#zoom * factor));
    if (!this.#flight) {
      if (this.#view === "chain") this.#placeOverviewCamera();
      else this.#placeStepCamera();
    }
    this.render();
  }

  resetZoom(): void {
    this.zoomBy(1 / this.#zoom);
  }

  /** Turns the torus by hand (buttons, keys, a drag). */
  rotate(dx: number, dy: number): void {
    this.#turn.y += dx;
    this.#turn.x += dy;
    this.render();
  }

  /** The camera flies (eased) to a new place, or with reduced motion cuts straight there. */
  #fly(to: Vector3, lookTo: Vector3): void {
    if (this.#options.reducedMotion) {
      this.#camera.position.copy(to);
      this.#lookAt.copy(lookTo);
      this.#camera.lookAt(lookTo);
      this.render();
      return;
    }
    this.#flight = { from: this.#camera.position.clone(), to, lookFrom: this.#lookAt.clone(), lookTo, start: performance.now(), done: () => undefined };
    this.#requestFrame();
  }

  /** Whether anything moves: a flight, or (with motion allowed) an opened star's torus, ring and trails. */
  #moving(): boolean {
    return this.#flight !== null || (this.#view === "step" && !this.#options.reducedMotion);
  }

  #requestFrame(): void {
    if (this.#frame !== null || !this.#visible) return;
    this.#frame = requestAnimationFrame((now) => {
      this.#frame = null;
      this.#tick(now);
    });
  }

  #tick(now: number): void {
    if (this.#flight) {
      const t = Math.min(1, (now - this.#flight.start) / FLIGHT_MS);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      this.#camera.position.lerpVectors(this.#flight.from, this.#flight.to, eased);
      this.#lookAt.lerpVectors(this.#flight.lookFrom, this.#flight.lookTo, eased);
      this.#camera.lookAt(this.#lookAt);
      if (t >= 1) {
        const { done } = this.#flight;
        this.#flight = null;
        done();
      }
    }
    this.render(now);
    if (this.#moving()) this.#requestFrame();
  }

  /** The star under a point on the canvas (in pixels from its corner), if any, in the overview. */
  starAt(x: number, y: number, width: number, height: number): number | null {
    if (this.#view !== "chain") return null;
    const raycaster = new Raycaster();
    raycaster.setFromCamera(new Vector2((x / width) * 2 - 1, -(y / height) * 2 + 1), this.#camera);
    const hit = raycaster.intersectObjects(this.#halos as Object3D[])[0] ?? raycaster.intersectObjects(this.#stars as Object3D[])[0];
    if (!hit) return null;
    const halo = this.#halos.indexOf(hit.object as Sprite);
    return halo >= 0 ? halo : (hit.object.userData.index as number);
  }

  /** What the HTML labels name, and where: the digit marks in the overview; O, Q, the ring and q in an opened star. */
  labels(): SceneLabel[] {
    if (this.#view === "chain") {
      const labels: SceneLabel[] = [];
      // just inside the right-hand end of each mark, where the stars are low and the space is empty
      for (let digits = 50; digits <= this.#digitAxisTop; digits += 50)
        labels.push({ key: `digits-${digits}`, text: `${digits} digits`, point: new Vector3(CHAIN_HALF_WIDTH + 0.4, this.#heightOf(digits) + 0.12, -WINDING_DEPTH - 0.6), side: "left" });
      return labels;
    }
    return [
      { key: "identity", text: "O", point: this.#ringMarks.identity.getWorldPosition(new Vector3()).add(new Vector3(0, 0.12, 0)), side: "above" },
      { key: "q", text: "Q", point: this.#ringMarks.q.getWorldPosition(new Vector3()).add(new Vector3(0.1, 0.02, 0)), side: "right" },
      { key: "ring", text: "q points", point: this.#ring.getWorldPosition(new Vector3()), side: "center" },
      { key: "next", text: "q: the next number down", point: this.#positions[this.#selected + 1].clone().add(new Vector3(0, 0.3, 0)), side: "above" },
    ];
  }

  render(now = performance.now()): void {
    const seconds = (now - this.#startTime) / 1000;
    const animate = !this.#options.reducedMotion && this.#view === "step";
    this.#trail.uniforms.time.value = animate ? seconds : 0;
    this.#torus.rotation.set(this.#turn.x, this.#turn.y + (animate ? seconds * 0.25 : 0), 0);
    this.#ring.rotation.z = animate ? -seconds * 0.12 : 0; // the particles drift round their loop
    if (this.#composer) this.#composer.render();
    else this.#renderer.render(this.#scene, this.#camera);
    this.#judgeSpeed(now);
    const size = this.#renderer.getSize(new Vector2());
    this.#options.onRender?.((point) => {
      const projected = point.clone().project(this.#camera);
      return { x: ((projected.x + 1) / 2) * size.x, y: ((1 - projected.y) / 2) * size.y };
    });
  }

  /** Full quality whose frames come too slowly (counted only while frames come back to back) goes light for good. */
  #judgeSpeed(now: number): void {
    if (this.#quality !== "full" || this.#judging.frames >= FRAMES_TO_JUDGE || !this.#moving()) {
      this.#judging.last = 0;
      return;
    }
    if (this.#judging.last > 0) {
      this.#judging.totalMs += now - this.#judging.last;
      this.#judging.frames++;
      if (this.#judging.frames === FRAMES_TO_JUDGE && this.#judging.totalMs / FRAMES_TO_JUDGE > SLOW_FRAME_MS) {
        this.#composer?.dispose();
        this.#composer = null;
        this.#quality = "light";
        this.#options.onQualityChange?.("light");
      }
    }
    this.#judging.last = now;
  }

  dispose(): void {
    if (this.#frame !== null) cancelAnimationFrame(this.#frame);
    this.#composer?.dispose();
    for (const item of this.#disposables) item.dispose();
    this.#renderer.dispose();
  }
}
