// The 3D view of a certificate chain (CertificateExplorer.tsx), the only module that
// imports three.js, so the page loads it on its own and only when the view is on
// screen. Two views:
// - the chain: one star per number, across by its place in the chain and up by its
//   digits (the same literal layout as the static chart, lib/certificateChart.ts);
// - a step: on one side a torus, which is what every non-singular elliptic curve is
//   over the complex numbers (the same picture for every step: its finer shape isn't
//   drawn); on the other, the curve modulo N, where Q, 2Q, 3Q, … come back to the
//   identity after exactly q steps, drawn as a loop and not to scale. Q is never put
//   on the torus: modulo N it's a pair of whole numbers, with no place there.
// It draws only when something changes (no loop while idle).

import {
  AmbientLight,
  BufferGeometry,
  Color,
  DirectionalLight,
  Group,
  Line,
  LineDashedMaterial,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from "three";

export interface SceneStar {
  digits: number;
  /** The final q, proven by Miller–Rabin rather than by a step. */
  last: boolean;
}

export interface SceneColors {
  background: string;
  foreground: string;
  muted: string;
  accent: string;
}

export interface SceneOptions {
  reducedMotion: boolean;
  /** Called after every frame, with a function from a point in the scene to the canvas's pixels (for HTML labels). */
  onRender?: (project: (point: Vector3) => { x: number; y: number }) => void;
}

/** The chain view's extent: places across from −CHAIN_HALF_WIDTH to +, digits up from 0 to CHAIN_HEIGHT. */
const CHAIN_HALF_WIDTH = 2.2;
const CHAIN_HEIGHT = 2;
const ZOOM_MS = 650;
/** Dots drawn along the orbit loop: Q, 2Q, 3Q, … and then O, the identity. */
export const ORBIT_DOTS_SHOWN = 8;

export type SceneView = "chain" | "step";

export class CertificateScene {
  readonly #renderer: WebGLRenderer;
  readonly #scene = new Scene();
  readonly #camera = new PerspectiveCamera(35, 2, 0.1, 100);
  readonly #chain = new Group();
  readonly #step = new Group();
  readonly #torus: Mesh;
  readonly #stars: Mesh[] = [];
  readonly #ring: Mesh;
  readonly #options: SceneOptions;
  readonly #materials: { star: MeshStandardMaterial; last: MeshStandardMaterial; link: LineDashedMaterial; torus: MeshStandardMaterial; orbit: MeshBasicMaterial; orbitLine: LineDashedMaterial; identity: MeshBasicMaterial; ring: MeshBasicMaterial };
  #view: SceneView = "chain";
  #selected = 0;
  #animation: number | null = null;
  #rotation = { x: 0.5, y: 0.4 };
  /** Pinch or wheel zoom in the full-window view: 1 fits the view, more is closer. */
  #zoom = 1;
  readonly #digitAxisTop: number;
  readonly #starCount: number;

  constructor(canvas: HTMLCanvasElement, stars: readonly SceneStar[], digitAxisTop: number, colors: SceneColors, options: SceneOptions) {
    this.#options = options;
    this.#digitAxisTop = digitAxisTop;
    this.#starCount = stars.length;
    this.#renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.#renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.#materials = {
      star: new MeshStandardMaterial({ roughness: 0.4 }),
      last: new MeshStandardMaterial({ roughness: 0.4 }),
      link: new LineDashedMaterial({ dashSize: 0.05, gapSize: 0.04 }),
      torus: new MeshStandardMaterial({ roughness: 0.55, metalness: 0.05 }),
      orbit: new MeshBasicMaterial(),
      orbitLine: new LineDashedMaterial({ dashSize: 0.04, gapSize: 0.05 }),
      identity: new MeshBasicMaterial(),
      ring: new MeshBasicMaterial({ transparent: true, opacity: 0.35 }),
    };
    this.#scene.add(new AmbientLight(0xffffff, 1.2));
    const light = new DirectionalLight(0xffffff, 2.2);
    light.position.set(2, 3, 4);
    this.#scene.add(light);

    // the chain: literal positions, the same as the static chart's
    const largest = stars[0].digits;
    const points = stars.map((star, index) => this.#chainPosition(index, star.digits));
    stars.forEach((star, index) => {
      const radius = 0.02 + 0.06 * (star.digits / largest);
      const mesh = new Mesh(new SphereGeometry(radius, 20, 14), star.last ? this.#materials.last : this.#materials.star);
      mesh.position.copy(points[index]);
      mesh.userData.index = index;
      this.#stars.push(mesh);
      this.#chain.add(mesh);
    });
    const link = new Line(new BufferGeometry().setFromPoints(points), this.#materials.link);
    link.computeLineDistances();
    this.#chain.add(link);
    this.#ring = new Mesh(new TorusGeometry(0.12, 0.008, 8, 48), this.#materials.ring);
    this.#chain.add(this.#ring);

    // a step: the torus on the left, the orbit modulo N on the right
    this.#torus = new Mesh(new TorusGeometry(0.8, 0.32, 48, 96), this.#materials.torus);
    this.#torus.position.set(-1.15, 0, 0);
    this.#step.add(this.#torus);
    const orbit = new Group();
    orbit.position.set(1.25, 0, 0);
    const loopRadius = 0.75;
    const dotAngle = (index: number) => Math.PI / 2 - (index + 1) * 0.32; // Q just after O at the top, going round
    for (let index = 0; index < ORBIT_DOTS_SHOWN; index++) {
      const dot = new Mesh(new SphereGeometry(index === 0 ? 0.06 : 0.04, 16, 12), this.#materials.orbit);
      dot.position.set(Math.cos(dotAngle(index)) * loopRadius, Math.sin(dotAngle(index)) * loopRadius, 0);
      orbit.add(dot);
    }
    const identity = new Mesh(new SphereGeometry(0.06, 16, 12), this.#materials.identity);
    identity.position.set(0, loopRadius, 0);
    orbit.add(identity);
    // the rest of the loop, dashed: far more points than can be drawn
    const arc: Vector3[] = [];
    for (let angle = dotAngle(ORBIT_DOTS_SHOWN - 1) - 0.2; angle > Math.PI / 2 - 2 * Math.PI + 0.15; angle -= 0.05)
      arc.push(new Vector3(Math.cos(angle) * loopRadius, Math.sin(angle) * loopRadius, 0));
    const rest = new Line(new BufferGeometry().setFromPoints(arc), this.#materials.orbitLine);
    rest.computeLineDistances();
    orbit.add(rest);
    orbit.userData.loopRadius = loopRadius;
    orbit.userData.dotAngle = dotAngle;
    this.#step.add(orbit);
    this.#step.userData.orbit = orbit;

    this.#scene.add(this.#chain);
    this.#scene.add(this.#step);
    this.#step.visible = false;
    this.setColors(colors);
    this.#placeChainCamera();
    this.select(0);
  }

  /** Where a number sits in the chain view: across by its place, up by its digits (both literal). */
  #chainPosition(index: number, digits: number): Vector3 {
    const along = this.#starCount === 1 ? 0.5 : index / (this.#starCount - 1);
    return new Vector3(-CHAIN_HALF_WIDTH + along * 2 * CHAIN_HALF_WIDTH, (digits / this.#digitAxisTop) * CHAIN_HEIGHT - CHAIN_HEIGHT / 2, 0);
  }

  /** The chain view's axis ends, for the HTML labels: the digit axis's 0 and top, the first and last places. */
  chainAxisAnchors(): { digitsBottom: Vector3; digitsTop: Vector3; firstPlace: Vector3; lastPlace: Vector3 } {
    const bottom = -CHAIN_HEIGHT / 2;
    return {
      digitsBottom: new Vector3(-CHAIN_HALF_WIDTH - 0.1, bottom, 0),
      // the top's label sits above the line, clear of the first star
      digitsTop: new Vector3(-CHAIN_HALF_WIDTH - 0.3, bottom + CHAIN_HEIGHT + 0.22, 0),
      firstPlace: new Vector3(-CHAIN_HALF_WIDTH, bottom - 0.12, 0),
      lastPlace: new Vector3(CHAIN_HALF_WIDTH, bottom - 0.12, 0),
    };
  }

  /** Where the orbit's labelled points are, for the HTML labels: O, Q, 2Q and the dashed rest. */
  orbitAnchors(): { identity: Vector3; q: Vector3; centre: Vector3 } {
    const orbit = this.#step.userData.orbit as Group;
    const radius = orbit.userData.loopRadius as number;
    const angle = orbit.userData.dotAngle as (index: number) => number;
    const at = (theta: number, scale = 1.28) => new Vector3(Math.cos(theta) * radius * scale, Math.sin(theta) * radius * scale, 0).add(orbit.position);
    return { identity: at(Math.PI / 2, 1.12), q: at(angle(0), 1.15), centre: orbit.position.clone() };
  }

  get view(): SceneView {
    return this.#view;
  }

  get selected(): number {
    return this.#selected;
  }

  setColors(colors: SceneColors): void {
    const color = (value: string) => new Color(value);
    this.#materials.star.color = color(colors.foreground);
    this.#materials.last.color = color(colors.accent);
    this.#materials.link.color = color(colors.muted);
    this.#materials.torus.color = color(colors.muted);
    this.#materials.orbit.color = color(colors.foreground);
    this.#materials.orbitLine.color = color(colors.muted);
    this.#materials.identity.color = color(colors.accent);
    this.#materials.ring.color = color(colors.accent);
    this.render();
  }

  resize(width: number, height: number): void {
    this.#renderer.setSize(width, height, false);
    this.#camera.aspect = width / height;
    this.#camera.updateProjectionMatrix();
    if (this.#view === "chain") this.#placeChainCamera();
    else this.#placeStepCamera();
    this.render();
  }

  /** Far enough back that the chain, or the step's two pictures, fill the width. */
  #distanceFor(halfWidth: number, halfHeight: number): number {
    const verticalFov = (this.#camera.fov * Math.PI) / 180;
    const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * this.#camera.aspect);
    return (Math.max(halfWidth / Math.tan(horizontalFov / 2), halfHeight / Math.tan(verticalFov / 2)) * 1.08) / this.#zoom;
  }

  #placeChainCamera(): void {
    this.#camera.position.set(0, 0, this.#distanceFor(CHAIN_HALF_WIDTH + 0.4, CHAIN_HEIGHT / 2 + 0.35));
    this.#camera.lookAt(0, 0, 0);
  }

  #placeStepCamera(): void {
    this.#camera.position.set(0, 0, this.#distanceFor(2.25, 1.25));
    this.#camera.lookAt(0, 0, 0);
  }

  select(index: number): void {
    this.#selected = Math.max(0, Math.min(this.#stars.length - 1, index));
    this.#ring.position.copy(this.#stars[this.#selected].position);
    this.render();
  }

  /** Into the chosen step (not the last number: Miller–Rabin proves it, there's no curve). */
  zoomIn(): boolean {
    if (this.#view === "step" || this.#selected === this.#stars.length - 1) return false;
    const target = this.#stars[this.#selected].position.clone();
    this.#animate(
      (t) => {
        this.#placeChainCamera();
        this.#camera.position.lerp(target.clone().add(new Vector3(0, 0, 0.6)), t * t);
        this.#camera.lookAt(new Vector3().lerpVectors(new Vector3(), target, t));
      },
      () => this.#show("step"),
    );
    return true;
  }

  zoomOut(): void {
    if (this.#view === "chain") return;
    this.#show("chain");
  }

  /** Closer or further (a pinch or the wheel, full window only), within 0.6 to 3 times the fitted view. */
  zoomBy(factor: number): void {
    this.#zoom = Math.min(3, Math.max(0.6, this.#zoom * factor));
    if (this.#view === "chain") this.#placeChainCamera();
    else this.#placeStepCamera();
    this.render();
  }

  /** Back to the fitted view (leaving the full window). */
  resetZoom(): void {
    this.zoomBy(1 / this.#zoom);
  }

  /** Turns the torus, from the buttons, the keyboard or a drag: no animation needed. */
  rotate(dx: number, dy: number): void {
    this.#rotation.y += dx;
    this.#rotation.x += dy;
    this.#applyRotation();
    this.render();
  }

  #applyRotation(): void {
    this.#torus.rotation.set(this.#rotation.x, this.#rotation.y, 0);
  }

  #show(view: SceneView): void {
    this.#view = view;
    this.#chain.visible = view === "chain";
    this.#step.visible = view === "step";
    if (view === "chain") this.#placeChainCamera();
    else {
      this.#applyRotation();
      this.#placeStepCamera();
    }
    this.render();
  }

  /** Runs `frame` from t = 0 to 1, then `done`; under reduced motion, straight to `done`. */
  #animate(frame: (t: number) => void, done: () => void): void {
    if (this.#animation !== null) cancelAnimationFrame(this.#animation);
    if (this.#options.reducedMotion) {
      done();
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / ZOOM_MS);
      frame(t);
      this.render();
      if (t < 1) this.#animation = requestAnimationFrame(step);
      else {
        this.#animation = null;
        done();
      }
    };
    this.#animation = requestAnimationFrame(step);
  }

  /** The star under a point on the canvas (in pixels from its corner), if any, in the chain view. */
  starAt(x: number, y: number, width: number, height: number): number | null {
    if (this.#view !== "chain") return null;
    const raycaster = new Raycaster();
    raycaster.setFromCamera(new Vector2((x / width) * 2 - 1, -(y / height) * 2 + 1), this.#camera);
    const hit = raycaster.intersectObjects(this.#stars as Object3D[])[0];
    return hit ? (hit.object.userData.index as number) : null;
  }

  render(): void {
    this.#renderer.render(this.#scene, this.#camera);
    const size = this.#renderer.getSize(new Vector2());
    this.#options.onRender?.((point) => {
      const projected = point.clone().project(this.#camera);
      return { x: ((projected.x + 1) / 2) * size.x, y: ((1 - projected.y) / 2) * size.y };
    });
  }

  dispose(): void {
    if (this.#animation !== null) cancelAnimationFrame(this.#animation);
    this.#scene.traverse((object) => {
      if (object instanceof Mesh || object instanceof Line) object.geometry.dispose();
    });
    for (const material of Object.values(this.#materials)) material.dispose();
    this.#renderer.dispose();
  }
}
