"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { shortNumber } from "@/lib/certificateCheck";
import { chainStars, digitAxisTop, starDescription } from "@/lib/certificateChart";
import { formatWholeNumber } from "@/lib/formatNumber";
import type { CertificateStep } from "@/lib/primes/primalityCertificate";
import type { CertificateScene, SceneColors } from "./certificateScene";
import styles from "./CertificateExplorer.module.scss";

interface Props {
  steps: CertificateStep[];
  /** The static chart, built into the HTML: shown until the 3D view is ready, and instead of it without WebGL. */
  children: ReactNode;
}

type Status = "static" | "loading" | "ready" | "no-webgl" | "failed";

/** Whether this browser can draw WebGL at all, asked before three.js is downloaded. */
function webGlAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/** A CSS colour (custom properties and color-mix included) as #rrggbb, by painting one pixel with it. */
function resolvedColor(element: HTMLElement, value: string): string {
  const probe = document.createElement("span");
  probe.style.color = value;
  element.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return "#888888";
  context.fillStyle = computed;
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
  return `#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

function sceneColors(element: HTMLElement): SceneColors {
  return {
    background: resolvedColor(element, "var(--background)"),
    foreground: resolvedColor(element, "var(--foreground)"),
    muted: resolvedColor(element, "color-mix(in oklch, var(--foreground) 50%, var(--background))"),
    accent: resolvedColor(element, "var(--heat-text)"),
  };
}

interface Label {
  key: string;
  text: string;
  x: number;
  y: number;
  /** Which side of its point the label sits on, so it never covers what it names. */
  side: "left" | "right" | "below" | "above" | "center";
}

/**
 * The certificate chain in 3D (certificateScene.ts, three.js), in /how-it-works'
 * proofs section. three.js is loaded only once this is on screen, and only if the
 * browser has WebGL; until then, and otherwise, the static chart shows. Buttons and
 * the keyboard do everything (← → choose, Enter zooms in; in a step, ← → ↑ ↓ turn
 * the torus); what's chosen is said in words, for everyone and for screen readers.
 */
export function CertificateExplorer({ steps, children }: Props) {
  const stars = chainStars(steps);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<CertificateScene | null>(null);
  const [status, setStatus] = useState<Status>("static");
  const [selected, setSelected] = useState(0);
  const [view, setView] = useState<"chain" | "step">("chain");
  const [labels, setLabels] = useState<Label[]>([]);

  // load three.js once this is on screen
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      if (!webGlAvailable()) {
        setStatus("no-webgl");
        return;
      }
      setStatus("loading");
    });
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, []);

  // true from the moment loading starts, and through "ready": the scene lives as long as this does
  const wantsScene = status === "loading" || status === "ready";
  useEffect(() => {
    if (!wantsScene) return;
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
    const recolor = () => wrapperRef.current && sceneRef.current?.setColors(sceneColors(wrapperRef.current));
    import("./certificateScene")
      .then(({ CertificateScene }) => {
        const canvas = canvasRef.current;
        const wrapper = wrapperRef.current;
        if (cancelled || !canvas || !wrapper) return;
        const scene = new CertificateScene(
          canvas,
          stars.map((star) => ({ digits: star.digits, last: star.step === null })),
          digitAxisTop(stars[0].digits),
          sceneColors(wrapper),
          {
            reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
            // the first frame is drawn while the scene is being built: no labels until it exists
            onRender: (project) => sceneRef.current && setLabels(labelsFor(sceneRef.current, project, stars.length, stars[0].digits)),
          },
        );
        sceneRef.current = scene;
        resizeObserver = new ResizeObserver(() => scene.resize(canvas.clientWidth, canvas.clientHeight));
        resizeObserver.observe(canvas);
        colorScheme.addEventListener("change", recolor);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        console.warn("The 3D certificate view couldn’t start:", error);
        if (!cancelled) setStatus("failed");
      });
    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      colorScheme.removeEventListener("change", recolor);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
    // stars come from the page's certificate, fixed for the page's life
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantsScene]);

  const choose = useCallback(
    (index: number) => {
      const scene = sceneRef.current;
      if (!scene) return;
      scene.select(index);
      setSelected(scene.selected);
    },
    [],
  );

  const zoomIn = () => {
    const scene = sceneRef.current;
    if (scene?.zoomIn()) setView("step");
  };
  const zoomOut = () => {
    sceneRef.current?.zoomOut();
    setView("chain");
  };
  const turn = (dx: number, dy: number) => sceneRef.current?.rotate(dx, dy);

  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = view === "step";
    const keys: Record<string, () => void> = step
      ? { ArrowLeft: () => turn(-0.25, 0), ArrowRight: () => turn(0.25, 0), ArrowUp: () => turn(0, -0.25), ArrowDown: () => turn(0, 0.25) }
      : { ArrowLeft: () => choose(selected - 1), ArrowRight: () => choose(selected + 1), Home: () => choose(0), End: () => choose(stars.length - 1), Enter: zoomIn };
    const action = keys[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  };

  // ── the full window: the same <dialog>, shown modally, so the canvas never moves ──
  const dialogRef = useRef<HTMLDialogElement>(null);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  // after the full window closes, focus goes back to the button that opened it, once it's shown again
  const returnFocus = useRef(false);
  useEffect(() => {
    if (expanded || !returnFocus.current) return;
    returnFocus.current = false;
    expandButtonRef.current?.focus();
  }, [expanded]);

  // closing the inline dialog to reopen it modally queues a "close" event of its own: that one is ignored
  const reopening = useRef(false);
  const expand = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    reopening.current = true;
    dialog.close();
    dialog.showModal(); // the page behind becomes inert: focus stays inside; Esc closes it
    document.documentElement.style.overflow = "hidden";
    setExpanded(true);
    stageRef.current?.focus();
  };
  // A modal dialog keeps focus off the page behind, but Tab past its last control would go to the
  // browser's own toolbar: in the full window, Tab wraps round instead, so focus stays inside.
  const onDialogKeyDown = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    if (!expanded || event.key !== "Tab") return;
    const focusable = [...event.currentTarget.querySelectorAll<HTMLElement>("button, [tabindex='0']")].filter(
      (element) => !element.hasAttribute("disabled") && element.offsetParent !== null,
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };
  // Esc and "Shrink back" both close the modal dialog; it then shows inline again, as it was
  const shrink = () => dialogRef.current?.close();
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => {
      if (reopening.current) {
        reopening.current = false;
        return;
      }
      document.documentElement.style.overflow = "";
      sceneRef.current?.resetZoom();
      dialog.show();
      returnFocus.current = true;
      setExpanded(false);
    };
    dialog.addEventListener("close", onClose);
    return () => {
      dialog.removeEventListener("close", onClose);
      document.documentElement.style.overflow = "";
    };
  }, [wantsScene]);

  // taps choose stars everywhere; drags turn the torus and pinches zoom, in the full window only
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(0);
  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    moved.current = 0;
    if (expanded) event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const previous = pointers.current.get(event.pointerId);
    if (!previous || !expanded) return;
    const dx = event.clientX - previous.x;
    const dy = event.clientY - previous.y;
    moved.current += Math.abs(dx) + Math.abs(dy);
    if (pointers.current.size === 2) {
      const [first, second] = [...pointers.current.entries()];
      const other = first[0] === event.pointerId ? second[1] : first[1];
      const before = Math.hypot(previous.x - other.x, previous.y - other.y);
      const after = Math.hypot(event.clientX - other.x, event.clientY - other.y);
      if (before > 0) sceneRef.current?.zoomBy(after / before);
    } else if (view === "step") turn(dx * 0.01, dy * 0.01);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  };
  const onPointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(event.pointerId);
    const scene = sceneRef.current;
    if (!scene || moved.current > 6) return; // a drag, not a tap
    const rect = event.currentTarget.getBoundingClientRect();
    const hit = scene.starAt(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
    if (hit === null) return;
    if (hit === selected) zoomIn();
    else choose(hit);
  };
  const onWheel = (event: React.WheelEvent) => {
    if (!expanded) return; // inline, the wheel scrolls the page
    sceneRef.current?.zoomBy(Math.exp(-event.deltaY * 0.0015));
  };

  const ready = status === "ready";
  const star = stars[selected];
  const step = star.step;
  return (
    <div ref={wrapperRef} className={styles.explorer} data-testid="certificate-explorer" data-status={status}>
      {/* the static chart, until the 3D view is ready (and for good without WebGL) */}
      <div hidden={ready}>{children}</div>
      {status === "no-webgl" && <p className="text-sm text-muted">The 3D view needs WebGL, which this browser doesn’t offer.</p>}
      {status === "failed" && <p className="text-sm text-muted">The 3D view couldn’t load.</p>}
      {wantsScene && (
        // inline it's shown as part of the page (a group); full window it's a modal dialog
        <dialog
          ref={dialogRef}
          open
          className={styles.dialog}
          role={expanded ? undefined : "group"}
          aria-label="The certificate chain in 3D"
          data-testid="certificate-dialog"
          hidden={!ready}
          onKeyDown={onDialogKeyDown}
        >
          <div className={styles.topBar} hidden={!expanded}>
            <button type="button" className={styles.button} onClick={shrink}>
              Shrink back
            </button>
          </div>
          <div
            ref={stageRef}
            className={styles.stage}
            tabIndex={0}
            role="group"
            aria-label="← and → choose a number, Enter zooms into its step"
            onKeyDown={onKeyDown}
            onWheel={onWheel}
            data-testid="certificate-stage"
          >
            <canvas ref={canvasRef} aria-hidden onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} />
            {labels.map((label) => (
              <span key={label.key} className={styles.label} data-side={label.side} style={{ left: label.x, top: label.y }} aria-hidden>
                {label.text}
              </span>
            ))}
          </div>
          <div className={styles.panel}>
            <div className={styles.controls}>
              {view === "chain" ? (
                <>
                  <button type="button" className={styles.button} onClick={() => choose(selected - 1)} disabled={selected === 0} aria-label="Previous number">
                    ←
                  </button>
                  <button type="button" className={styles.button} onClick={() => choose(selected + 1)} disabled={selected === stars.length - 1} aria-label="Next number">
                    →
                  </button>
                  <button type="button" className={styles.button} onClick={zoomIn} disabled={!step}>
                    Zoom into this step
                  </button>
                </>
              ) : (
                <>
                  <button type="button" className={styles.button} onClick={zoomOut}>
                    Back to the chain
                  </button>
                  <button type="button" className={styles.button} onClick={() => turn(-0.35, 0)} aria-label="Turn the torus left">
                    ↺
                  </button>
                  <button type="button" className={styles.button} onClick={() => turn(0.35, 0)} aria-label="Turn the torus right">
                    ↻
                  </button>
                  <button type="button" className={styles.button} onClick={() => turn(0, -0.35)} aria-label="Tip the torus back">
                    ↑
                  </button>
                </>
              )}
              <button ref={expandButtonRef} type="button" className={styles.button} onClick={expand} hidden={expanded} data-testid="certificate-expand">
                Full window
              </button>
            </div>
            <p className={styles.described} role="status" data-testid="certificate-described">
              {view === "chain" ? starDescription(star, stars.length) : `Step ${selected + 1} of ${steps.length}.`}
            </p>
            {view === "step" && step && (
              <>
                <dl className={styles.stepFacts} data-testid="certificate-step-facts">
                  <dt>N</dt>
                  <dd>
                    {shortNumber(step.number)} ({formatWholeNumber(BigInt(step.number.toString().length))} digits)
                  </dd>
                  <dt>a</dt>
                  <dd>{shortNumber(step.curveA)}</dd>
                  <dt>b</dt>
                  <dd>{shortNumber(step.curveB)}</dd>
                  <dt>Q</dt>
                  <dd>
                    ({shortNumber(step.pointX)}, {shortNumber(step.pointY)})
                  </dd>
                  <dt>q</dt>
                  <dd>
                    {shortNumber(step.orderPrime)} ({formatWholeNumber(BigInt(step.orderPrime.toString().length))} digits)
                  </dd>
                </dl>
                <div className={styles.pictureNotes}>
                  <p>
                    Left: over the complex numbers, every non-singular elliptic curve is a torus, so this picture is the
                    same for every step. It isn’t this curve’s own shape, and <em>Q</em> isn’t on it.
                  </p>
                  <p>
                    Right: modulo <em>N</em>, the curve is a finite set of points. Adding <em>Q</em> to itself gives 2
                    <em>Q</em>, 3<em>Q</em>, …, and after exactly <em>q</em> steps it comes back to <em>O</em>, the
                    identity: <em>q</em> points in all, drawn as a loop and not to scale. The checker confirmed that{" "}
                    <em>Q</em> is on the curve, that <em>q</em> · <em>Q</em> = <em>O</em>, and that <em>q</em> is big
                    enough to prove <em>N</em>.
                  </p>
                </div>
              </>
            )}
          </div>
        </dialog>
      )}
    </div>
  );
}

/** The labels drawn over the canvas: the chain's axes, or the step's orbit. */
function labelsFor(
  scene: CertificateScene,
  project: (point: import("three").Vector3) => { x: number; y: number },
  count: number,
  largestDigits: number,
): Label[] {
  const at = (key: string, text: string, point: import("three").Vector3, side: Label["side"]) => ({ key, text, side, ...project(point) });
  if (scene.view === "chain") {
    const anchors = scene.chainAxisAnchors();
    return [
      at("digits-top", `${digitAxisTop(largestDigits)} digits`, anchors.digitsTop, "right"),
      at("digits-bottom", "0", anchors.digitsBottom, "left"),
      at("first", "1", anchors.firstPlace, "below"),
      at("last", String(count), anchors.lastPlace, "below"),
    ].filter((label) => Number.isFinite(label.x) && Number.isFinite(label.y));
  }
  const anchors = scene.orbitAnchors();
  return [
    at("identity", "O", anchors.identity, "above"),
    at("q", "Q", anchors.q, "right"),
    // in the loop's empty middle; the torus needs no label: the note under the picture starts “Left: over the complex numbers”
    at("rest", "q points", anchors.centre, "center"),
  ].filter((label) => Number.isFinite(label.x) && Number.isFinite(label.y));
}
