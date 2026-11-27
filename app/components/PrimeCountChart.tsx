"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { formatWholeNumber } from "@/lib/formatNumber";
import {
  CHART_MARGIN,
  CHART_WIDTH,
  COUNT_RANGE,
  GAP_RANGE,
  PANEL_HEIGHT,
  SCHOENFELD_FROM,
  UNCONDITIONAL_UP_TO,
  X_RANGE,
  curvePoints,
  gapAt,
  log10Of,
  pathThrough,
  powerOfTenExponent,
  publishedPointsBeyond,
  schoenfeldBound,
  superscript,
  xPosition,
  yPosition,
  type CountPoint,
} from "@/lib/primeCountChart";
import type { CountSample } from "@/lib/primes/primeCounting";
import { usePrimeCount, type PrimeCountStatus } from "@/lib/primes/usePrimeCount";
import styles from "./PrimeCountChart.module.scss";

interface Props {
  /** Counted when the page was built, up to BUILD_COUNT_LIMIT, ascending. */
  built: CountSample[];
}

const subscribeToNothing = () => () => {};
const NUMBER_FORMAT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** 10ⁿ as text, for labels and the status line. */
function powerOfTen(exponent: number): string {
  return exponent === 0 ? "1" : `10${superscript(exponent)}`;
}

function statusText(status: PrimeCountStatus, countedUpTo: bigint): string {
  const reached = formatWholeNumber(countedUpTo);
  switch (status.kind) {
    case "waiting":
      return "Counted up to 10⁸ when this page was built.";
    case "counting":
      return `Counting… up to ${reached}`;
    case "paused":
      return `Counted up to ${reached}.`;
    case "reached-target":
      return "Counted up to 10¹⁰.";
    case "memory-limit":
      return `Counted up to ${reached}: that’s as far as this device’s memory allows.`;
    case "mismatch":
      return `Stopped. The count up to ${formatWholeNumber(status.x)} came to ${formatWholeNumber(status.counted)}, not the published ${formatWholeNumber(status.published)}. Stopped rather than show it.`;
    case "error":
      return `Counting stopped: ${status.message}.`;
  }
}

/**
 * /riemann-hypothesis's chart: π(x) against li(x), and the gap between them
 * under Schoenfeld's bound (lib/primeCountChart.ts). The build's counts are in
 * the HTML; once the chart is in view the browser counts on (usePrimeCount.ts).
 */
export function PrimeCountChart({ built }: Props) {
  const hydrated = useSyncExternalStore(subscribeToNothing, () => true, () => false);
  const last = built[built.length - 1];
  const { status, samples, countedUpTo, start, stop, keepCounting } = usePrimeCount(last.x, last.count);
  const figureRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const figure = figureRef.current;
    if (!figure) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        start();
        observer.disconnect();
      }
    });
    observer.observe(figure);
    return () => observer.disconnect();
  }, [start]);

  // a mismatch shows nothing counted in the browser
  const browserSamples = status.kind === "mismatch" ? [] : samples;
  const counted: CountPoint[] = [
    ...built.map((sample) => ({ ...sample, source: "built" as const })),
    ...browserSamples.map((sample) => ({ ...sample, source: "browser" as const })),
  ];
  const largestCounted = counted[counted.length - 1].x;
  const published = publishedPointsBeyond(largestCounted);
  const countedPowers = counted.filter(({ x }) => powerOfTenExponent(x) !== null);

  const countLine = pathThrough(counted.map(({ x, count }) => [log10Of(x), log10Of(count)]), COUNT_RANGE);
  const gapLine = pathThrough(counted.map((point) => [log10Of(point.x), Math.log10(Math.max(gapAt(point), 1))]), GAP_RANGE);
  const liLine = pathThrough(curvePoints("li", 1, 29.5), COUNT_RANGE);
  const unconditionalEnd = Math.log10(UNCONDITIONAL_UP_TO);
  const boundProven = pathThrough(curvePoints("bound", Math.log10(SCHOENFELD_FROM), unconditionalEnd), GAP_RANGE);
  const boundFromProof = pathThrough(curvePoints("bound", unconditionalEnd, 29.5), GAP_RANGE);

  const tableRows = [...countedPowers, ...published];
  const announcement = [...browserSamples].reverse().find(({ x }) => powerOfTenExponent(x) !== null);

  return (
    <figure ref={figureRef} className={styles.chart} aria-labelledby="prime-count-caption" data-testid="prime-count-chart">
      <p className={styles.panelTitle}>π(<em>x</em>) and li(<em>x</em>)</p>
      <svg viewBox={`0 0 ${CHART_WIDTH} ${PANEL_HEIGHT}`} className={styles.panel} aria-hidden="true" data-testid="count-panel">
        <Axes range={COUNT_RANGE} yTicks={[0, 10, 20]} />
        <path d={liLine} className={styles.liLine} />
        <path d={countLine} className={styles.countLine} data-testid="count-line" />
        {published.map((point) => (
          <circle
            key={String(point.x)}
            cx={xPosition(log10Of(point.x))}
            cy={yPosition(log10Of(point.count), COUNT_RANGE)}
            r={2.6}
            className={styles.publishedDot}
          />
        ))}
      </svg>
      <p className={styles.panelTitle}>
        li(<em>x</em>) − π(<em>x</em>)
      </p>
      <svg viewBox={`0 0 ${CHART_WIDTH} ${PANEL_HEIGHT}`} className={styles.panel} aria-hidden="true" data-testid="gap-panel">
        <rect
          x={xPosition(X_RANGE[0])}
          y={CHART_MARGIN.top}
          width={xPosition(Math.log10(SCHOENFELD_FROM)) - xPosition(X_RANGE[0])}
          height={PANEL_HEIGHT - CHART_MARGIN.top - CHART_MARGIN.bottom}
          className={styles.noBound}
        />
        <Axes range={GAP_RANGE} yTicks={[0, 5, 10, 15]} />
        <path d={boundProven} className={styles.boundLine} />
        <path d={boundFromProof} className={`${styles.boundLine} ${styles.boundFromProof}`} />
        <path d={gapLine} className={styles.countLine} data-testid="gap-line" />
        {countedPowers.map((point) => (
          <circle key={String(point.x)} cx={xPosition(log10Of(point.x))} cy={yPosition(Math.log10(Math.max(gapAt(point), 1)), GAP_RANGE)} r={2.6} className={styles.countedDot} />
        ))}
        {published.map((point) => (
          <circle
            key={String(point.x)}
            cx={xPosition(log10Of(point.x))}
            cy={yPosition(Math.log10(gapAt(point)), GAP_RANGE)}
            r={2.6}
            className={styles.publishedDot}
          />
        ))}
      </svg>

      <ul className={styles.legend}>
        <li>
          <span aria-hidden className={`${styles.swatch} ${styles.swatchCounted}`} />
          <span>
            π(<em>x</em>), counted here
          </span>
        </li>
        <li>
          <span aria-hidden className={`${styles.swatch} ${styles.swatchPublished}`} />
          <span>
            π(<em>x</em>), published
          </span>
        </li>
        <li>
          <span aria-hidden className={`${styles.swatch} ${styles.swatchLi}`} />
          <span>
            li(<em>x</em>)
          </span>
        </li>
        <li className={styles.legendGroup}>
          <span>Schoenfeld’s bound</span>
          <ul>
            <li>
              <span aria-hidden className={`${styles.swatch} ${styles.swatchBound}`} />
              <span>Proven without the hypothesis, from 2,657 to 1.101 × 10²⁶</span>
            </li>
            <li>
              <span aria-hidden className={`${styles.swatch} ${styles.swatchFromProof}`} />
              <span>Beyond 1.101 × 10²⁶: follows from the 2026 proof</span>
            </li>
            <li>
              <span aria-hidden className={`${styles.swatch} ${styles.swatchNoBound}`} />
              <span>The bound starts at 2,657</span>
            </li>
          </ul>
        </li>
      </ul>

      <figcaption id="prime-count-caption" className={styles.caption}>
        <span data-testid="prime-count-status">{statusText(status, countedUpTo)}</span>
        <span role="status" className="sr-only">
          {announcement ? `Counted up to ${powerOfTen(powerOfTenExponent(announcement.x)!)}: ${formatWholeNumber(announcement.count)} primes.` : ""}
        </span>
      </figcaption>
      <div className={styles.controls} hidden={!hydrated} suppressHydrationWarning>
        {status.kind === "counting" && (
          <button type="button" className={styles.button} onClick={stop}>
            Stop
          </button>
        )}
        {(status.kind === "reached-target" || (status.kind === "paused" && status.byReader)) && (
          <button type="button" className={styles.button} onClick={keepCounting}>
            Keep counting
          </button>
        )}
      </div>

      <details className={styles.numbers}>
        <summary className={styles.button}>Show the numbers</summary>
        <div className={styles.tableBox} role="region" aria-label="The prime counts in the chart" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th scope="col">
                  <em>x</em>
                </th>
                <th scope="col">π(<em>x</em>)</th>
                <th scope="col">
                  li(<em>x</em>) − π(<em>x</em>)
                </th>
                <th scope="col">Bound</th>
                <th scope="col">Counted</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((point) => {
                const exponent = powerOfTenExponent(point.x)!;
                return (
                  <tr key={String(point.x)} data-testid={`count-row-${exponent}`}>
                    <th scope="row">{powerOfTen(exponent)}</th>
                    <td>{formatWholeNumber(point.count)}</td>
                    <td>{NUMBER_FORMAT.format(Math.round(gapAt(point)))}</td>
                    <td>{10 ** exponent >= SCHOENFELD_FROM ? NUMBER_FORMAT.format(Math.floor(schoenfeldBound(10 ** exponent))) : "—"}</td>
                    <td>{point.source === "built" ? "when this page was built" : point.source === "browser" ? "in your browser" : "published"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

/** Both panels' frame: decades of x along the bottom, the panel's own powers of ten up the side. */
function Axes({ range, yTicks }: { range: readonly [number, number]; yTicks: number[] }) {
  const bottom = PANEL_HEIGHT - CHART_MARGIN.bottom;
  const left = CHART_MARGIN.left;
  const right = CHART_WIDTH - CHART_MARGIN.right;
  return (
    <g className={styles.axes}>
      {[5, 10, 15, 20, 25, 30].map((exponent) => (
        <g key={exponent}>
          <line x1={xPosition(exponent)} x2={xPosition(exponent)} y1={CHART_MARGIN.top} y2={bottom} className={styles.grid} />
          <text x={xPosition(exponent)} y={bottom + 16} textAnchor="middle">
            {powerOfTen(exponent)}
          </text>
        </g>
      ))}
      {yTicks.map((exponent) => (
        <g key={exponent}>
          <line x1={left} x2={right} y1={yPosition(exponent, range)} y2={yPosition(exponent, range)} className={styles.grid} />
          <text x={left - 5} y={yPosition(exponent, range) + 4} textAnchor="end">
            {powerOfTen(exponent)}
          </text>
        </g>
      ))}
      <line x1={left} x2={right} y1={bottom} y2={bottom} className={styles.axis} />
      <line x1={left} x2={left} y1={CHART_MARGIN.top} y2={bottom} className={styles.axis} />
    </g>
  );
}
