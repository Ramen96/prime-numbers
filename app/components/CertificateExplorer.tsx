"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { shortNumber } from "@/lib/certificateCheck";
import { chainStars, digitAxisTop, initialQuality, starDescription, type SceneQuality } from "@/lib/certificateChart";
import { tourStops } from "@/lib/certificateTour";
import { SOFTWARE_RENDERER_NAMES } from "@/lib/gpuAdapter";
import { formatWholeNumber } from "@/lib/formatNumber";
import type { CertificateStep } from "@/lib/primes/primalityCertificate";
import type { CertificateScene, MoveInput } from "./certificateScene";
import styles from "./CertificateExplorer.module.scss";

interface Props {
  steps: CertificateStep[];
  /** How the tour names the prime, e.g. "2⁶⁰⁷ − 1". */
  primeName: string;
  /** The static chart, built into the HTML: shown until the 3D view is ready, and instead of it without WebGL. */
  children: ReactNode;
}

type Status = "static" | "loading" | "ready" | "no-webgl" | "failed";

/**
 * Whether this browser can draw WebGL at all, asked before three.js is downloaded,
 * and the renderer's name where the browser gives it (a software one starts light).
 */
function webGlProbe(): { available: false } | { available: true; renderer: string | undefined } {
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!context) return { available: false };
    const info = context.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? String(context.getParameter(info.UNMASKED_RENDERER_WEBGL)) : undefined;
    context.getExtension("WEBGL_lose_context")?.loseContext(); // only a probe: give the context back
    return { available: true, renderer };
  } catch {
    return { available: false };
  }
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
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
function subscribeToReducedMotion(onChange: () => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** How long the tour, playing, stays at a stop: the torus's gluing and the descent take longer. */
const TOUR_STOP_MS: Partial<Record<string, number>> = { torus: 12_000, descend: 11_000 };
const TOUR_DEFAULT_STOP_MS = 8_000;

export function CertificateExplorer({ steps, primeName, children }: Props) {
  const stars = chainStars(steps);
  const stops = tourStops(stars, primeName);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<CertificateScene | null>(null);
  const [status, setStatus] = useState<Status>("static");
  const [selected, setSelected] = useState(0);
  const [view, setView] = useState<"chain" | "step">("chain");
  const [labels, setLabels] = useState<Label[]>([]);
  const [quality, setQuality] = useState<SceneQuality | null>(null);
  const rendererName = useRef<string | undefined>(undefined);

  // load three.js once this is on screen
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      const probe = webGlProbe();
      if (!probe.available) {
        setStatus("no-webgl");
        return;
      }
      rendererName.current = probe.renderer;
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
    let visibility: IntersectionObserver | null = null;
    const onTabVisibility = () => sceneRef.current?.setVisible(!document.hidden);
    import("./certificateScene")
      .then(({ CertificateScene }) => {
        const canvas = canvasRef.current;
        const wrapper = wrapperRef.current;
        if (cancelled || !canvas || !wrapper) return;
        const startingQuality = initialQuality(
          {
            cores: navigator.hardwareConcurrency,
            memoryGiB: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
            renderer: rendererName.current,
          },
          SOFTWARE_RENDERER_NAMES,
        );
        const scene = new CertificateScene(
          canvas,
          stars.map((star) => ({ digits: star.digits, last: star.step === null })),
          digitAxisTop(stars[0].digits),
          {
            reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
            quality: startingQuality,
            // the first frame is drawn while the scene is being built: no labels until it exists
            onRender: (project) => sceneRef.current && setLabels(labelsFor(sceneRef.current, project)),
            onQualityChange: setQuality,
            // flying can open and close steps and change the chosen star: the words and buttons follow
            onChange: ({ view: newView, selected: newSelected }) => {
              setView(newView);
              setSelected(newSelected);
            },
          },
        );
        sceneRef.current = scene;
        setQuality(startingQuality);
        // drawing stops while the view is off screen or the tab is hidden
        visibility = new IntersectionObserver((entries) => scene.setVisible(entries.some((entry) => entry.isIntersecting) && !document.hidden));
        visibility.observe(canvas);
        document.addEventListener("visibilitychange", onTabVisibility);
        resizeObserver = new ResizeObserver(() => scene.resize(canvas.clientWidth, canvas.clientHeight));
        resizeObserver.observe(canvas);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        console.warn("The 3D certificate view couldn’t start:", error);
        if (!cancelled) setStatus("failed");
      });
    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      visibility?.disconnect();
      document.removeEventListener("visibilitychange", onTabVisibility);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
    // stars come from the page's certificate, fixed for the page's life
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantsScene]);

  const flyTo = (index: number) => sceneRef.current?.flyToStar(Math.max(0, Math.min(stars.length - 1, index)));
  const zoomIn = () => sceneRef.current?.zoomIn();
  const zoomOut = () => sceneRef.current?.zoomOut();
  const turn = (dx: number, dy: number) => sceneRef.current?.rotate(dx, dy);

  // ── the guided tour: starts paused (only on request), one stop at a time ──
  const [tour, setTour] = useState<{ index: number; playing: boolean } | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeToReducedMotion, () => window.matchMedia(REDUCED_MOTION).matches, () => false);
  const tourIndex = tour?.index ?? null;
  useEffect(() => {
    if (tourIndex !== null) sceneRef.current?.showTourStop(stops[tourIndex].view);
    // stops come from the page's certificate, fixed for the page's life
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourIndex]);
  // playing stops at the last stop: the reader takes over from there
  const playing = tour !== null && tour.playing && tour.index < stops.length - 1;
  useEffect(() => {
    if (!tour || !playing) return;
    const timer = setTimeout(() => setTour({ index: tour.index + 1, playing: true }), TOUR_STOP_MS[stops[tour.index].view.kind] ?? TOUR_DEFAULT_STOP_MS);
    return () => clearTimeout(timer);
  }, [tour, playing, stops]);
  const startTour = () => setTour({ index: 0, playing: !reducedMotion }); // reduced motion: no autoplay
  const endTour = () => setTour(null);

  // ── free flight by keyboard: keys held, as a direction; nothing moves once they're let go ──
  const held = useRef(new Set<string>());
  const MOVE_KEYS: Record<string, [keyof MoveInput, number]> = {
    w: ["forward", 1], arrowup: ["forward", 1], s: ["forward", -1], arrowdown: ["forward", -1],
    a: ["right", -1], arrowleft: ["right", -1], d: ["right", 1], arrowright: ["right", 1],
    e: ["up", 1], " ": ["up", 1], q: ["up", -1],
  };
  const sendInput = () => {
    const input: MoveInput = { forward: 0, right: 0, up: 0 };
    for (const key of held.current) {
      const [axis, amount] = MOVE_KEYS[key];
      input[axis] = Math.max(-1, Math.min(1, input[axis] + amount));
    }
    sceneRef.current?.setMoveInput(input);
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    const key = event.key.toLowerCase();
    if (key === "enter") {
      event.preventDefault();
      zoomIn();
      return;
    }
    if (!(key in MOVE_KEYS) || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault(); // arrows and Space would scroll the page
    endTour(); // flying your own way breaks off the tour, wherever it is
    held.current.add(key);
    sendInput();
  };
  const onKeyUp = (event: React.KeyboardEvent) => {
    if (held.current.delete(event.key.toLowerCase())) sendInput();
  };
  const onBlur = () => {
    held.current.clear();
    sendInput();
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

  // A tap flies to a star. A mouse drag looks around, inline or full window; touch looks
  // (one finger) and flies (a pinch) only in the full window, so inline a swipe scrolls the page.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(0);
  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    moved.current = 0;
    if (expanded || event.pointerType === "mouse") event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const previous = pointers.current.get(event.pointerId);
    if (!previous || (!expanded && event.pointerType !== "mouse")) return;
    const dx = event.clientX - previous.x;
    const dy = event.clientY - previous.y;
    moved.current += Math.abs(dx) + Math.abs(dy);
    if (pointers.current.size === 2) {
      const [first, second] = [...pointers.current.entries()];
      const other = first[0] === event.pointerId ? second[1] : first[1];
      const before = Math.hypot(previous.x - other.x, previous.y - other.y);
      const after = Math.hypot(event.clientX - other.x, event.clientY - other.y);
      if (before > 0) sceneRef.current?.zoomBy(after / before); // spread to fly forward, pinch to fly back
    } else if (moved.current > 4) {
      endTour();
      sceneRef.current?.look(dx, dy);
    }
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  };
  const onPointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(event.pointerId);
    const scene = sceneRef.current;
    if (!scene || moved.current > 6) return; // a drag, not a tap
    const rect = event.currentTarget.getBoundingClientRect();
    const hit = scene.starAt(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
    if (hit !== null) flyTo(hit);
  };
  const onWheel = (event: React.WheelEvent) => {
    if (!expanded) return; // inline, the wheel scrolls the page
    endTour();
    sceneRef.current?.zoomBy(Math.exp(-event.deltaY * 0.0015));
  };

  const ready = status === "ready";
  const star = stars[selected];
  const step = star.step;
  return (
    <div ref={wrapperRef} className={styles.explorer} data-testid="certificate-explorer" data-status={status} data-quality={quality ?? undefined}>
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
            aria-label="Fly with W A S D or the arrow keys, Q and E to sink and rise; Enter opens the chosen star"
            onKeyDown={onKeyDown}
            onKeyUp={onKeyUp}
            onBlur={onBlur}
            onWheel={onWheel}
            data-testid="certificate-stage"
            data-open-step={view === "step" ? selected + 1 : undefined}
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
              {tour !== null ? (
                <>
                  {!reducedMotion && (
                    <button type="button" className={styles.button} onClick={() => setTour({ index: tour.index, playing: !playing })} disabled={tour.index === stops.length - 1} data-testid="tour-play">
                      {playing ? "Pause" : "Play"}
                    </button>
                  )}
                  <button type="button" className={styles.button} onClick={() => setTour({ index: tour.index - 1, playing: false })} disabled={tour.index === 0}>
                    Back
                  </button>
                  <button type="button" className={styles.button} onClick={() => setTour({ index: tour.index + 1, playing: false })} disabled={tour.index === stops.length - 1}>
                    Next
                  </button>
                  <button type="button" className={styles.button} onClick={endTour}>
                    Explore freely
                  </button>
                </>
              ) : view === "chain" ? (
                <>
                  <button type="button" className={styles.button} onClick={() => flyTo(selected - 1)} disabled={selected === 0} aria-label="Previous star">
                    ←
                  </button>
                  <button type="button" className={styles.button} onClick={() => flyTo(selected + 1)} disabled={selected === stars.length - 1} aria-label="Next star">
                    →
                  </button>
                  <button type="button" className={styles.button} onClick={zoomIn} disabled={!step}>
                    Open this step
                  </button>
                  <button type="button" className={styles.button} onClick={zoomOut}>
                    Back to the overview
                  </button>
                </>
              ) : (
                <>
                  <button type="button" className={styles.button} onClick={zoomOut}>
                    Back to the overview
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
              {tour === null && (
                <button type="button" className={`${styles.button} ${styles.primary}`} onClick={startTour} data-testid="tour-start">
                  Take the tour
                </button>
              )}
              <button ref={expandButtonRef} type="button" className={styles.button} onClick={expand} hidden={expanded} data-testid="certificate-expand">
                Full window
              </button>
            </div>
            <p className={styles.hint} hidden={tour !== null}>
              {expanded
                ? "Drag to look around. W A S D or the arrow keys fly, Q and E sink and rise, and the wheel or a pinch flies forward and back. Fly up to a star to open its step."
                : "Drag to look around (with a mouse). Click into the view, then W A S D or the arrow keys fly, and Q and E sink and rise. Fly up to a star to open its step."}
            </p>
            <p className={styles.described} role="status" data-testid="certificate-described">
              {tour !== null ? (
                <>
                  <span className={styles.tourStop}>
                    {tour.index + 1} of {stops.length}: {stops[tour.index].title}.
                  </span>{" "}
                  <span data-testid="tour-caption">{stops[tour.index].caption}</span>
                </>
              ) : view === "chain" ? (
                starDescription(star, stars.length)
              ) : (
                `Step ${selected + 1} of ${steps.length}.`
              )}
            </p>
            {view === "step" && step && (tour === null || ["check", "link"].includes(stops[tour.index].view.kind)) && (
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

/** The labels drawn over the canvas, where the scene says they go. */
function labelsFor(scene: CertificateScene, project: (point: import("three").Vector3) => { x: number; y: number }): Label[] {
  return scene
    .labels()
    .map(({ key, text, point, side }) => ({ key, text, side, ...project(point) }))
    .filter((label) => Number.isFinite(label.x) && Number.isFinite(label.y));
}
