// The /riemann-hypothesis chart (CLAUDE.md, After completion 2d): π(x) against
// li(x), and the gap between them under Schoenfeld's bound. Published values,
// where the bound applies and is proven, the points the chart samples, and its
// geometry, kept apart from React so they can be tested.

import { logarithmicIntegral } from "./primes/logarithmicIntegral.ts";

/**
 * π(10ⁿ) for n = 0 to 29, from OEIS A006880 and its b-file (oeis.org/A006880,
 * read 2026-11-26; the b-file is credited to David Baugh, and the values for
 * n = 28 and 29 to David Baugh and Kim Walisch). Index n is 10ⁿ.
 */
export const PUBLISHED_PRIME_COUNTS: readonly bigint[] = [
  0n,
  4n,
  25n,
  168n,
  1229n,
  9592n,
  78498n,
  664579n,
  5761455n,
  50847534n,
  455052511n,
  4118054813n,
  37607912018n,
  346065536839n,
  3204941750802n,
  29844570422669n,
  279238341033925n,
  2623557157654233n,
  24739954287740860n,
  234057667276344607n,
  2220819602560918840n,
  21127269486018731928n,
  201467286689315906290n,
  1925320391606803968923n,
  18435599767349200867866n,
  176846309399143769411680n,
  1699246750872437141327603n,
  16352460426841680446427399n,
  157589269275973410412739598n,
  1520698109714272166094258063n,
];

/**
 * round(li(10ⁿ)) − π(10ⁿ) for n = 0 to 29 (index 0 unused), from OEIS A057752
 * (oeis.org/A057752, read 2026-11-26). Near 10²⁹ an ordinary number can't hold
 * li(x) closely enough for this difference, so the chart's published points use
 * these values; the tests check them against a high-precision li.
 */
export const PUBLISHED_LI_GAPS: readonly bigint[] = [
  0n,
  2n,
  5n,
  10n,
  17n,
  38n,
  130n,
  339n,
  754n,
  1701n,
  3104n,
  11588n,
  38263n,
  108971n,
  314890n,
  1052619n,
  3214632n,
  7956589n,
  21949555n,
  99877775n,
  222744644n,
  597394254n,
  1932355208n,
  7250186216n,
  17146907278n,
  55160980939n,
  155891678121n,
  508666658006n,
  1427745660374n,
  4551193622464n,
];

/** The largest power of ten with a published count here. */
export const LARGEST_PUBLISHED_EXPONENT = PUBLISHED_PRIME_COUNTS.length - 1;

/** Schoenfeld's bound (Math. Comp. 30, 1976, Corollary 1) is stated from here up. */
export const SCHOENFELD_FROM = 2657;

/**
 * Up to here the bound is proven without the Riemann hypothesis: Johnston,
 * arXiv 2109.02249, Corollary 3.3, from Platt and Trudgian's check of the zeros
 * to height 3 × 10¹². Beyond it, it follows from the hypothesis.
 */
export const UNCONDITIONAL_UP_TO = 1.101e26;

/** The largest gap Schoenfeld's bound allows at x: √x · ln x / (8π). */
export function schoenfeldBound(x: number): number {
  return (Math.sqrt(x) * Math.log(x)) / (8 * Math.PI);
}

/** How far the browser counts before it asks to go on. */
export const COUNT_TARGET = 10n ** 10n;

/** Counted when the page is built (lib/buildTimePrimeCounts.ts); the browser goes on from here. */
export const BUILD_COUNT_LIMIT = 10n ** 8n;

/**
 * 20 points a decade, evenly spaced on a log scale: 10^(i/20) to three
 * significant figures, as whole numbers so every engine computes the same ones.
 */
const STEPS_PER_DECADE = [1000, 1122, 1259, 1413, 1585, 1778, 1995, 2239, 2512, 2818, 3162, 3548, 3981, 4467, 5012, 5623, 6310, 7079, 7943, 8913];

/** The points the chart samples, from 10 up to and including `upTo`, ascending, no repeats. */
export function samplePoints(upTo: bigint, from = 10n): bigint[] {
  const points: bigint[] = [];
  for (let decade = 1n; 10n ** decade / 10n <= upTo; decade++) {
    for (const step of STEPS_PER_DECADE) {
      const point = (BigInt(step) * 10n ** decade) / 1000n;
      if (point < from || point > upTo) continue;
      if (points.length === 0 || points[points.length - 1] < point) points.push(point);
    }
  }
  return points;
}

/** Whether `x` is a power of ten, and which: 10ⁿ gives n, anything else null. */
export function powerOfTenExponent(x: bigint): number | null {
  const digits = x.toString();
  return /^10*$/.test(digits) ? digits.length - 1 : null;
}

/** One point of the chart: a count of the primes up to x, and where it came from. */
export interface CountPoint {
  x: bigint;
  count: bigint;
  source: "built" | "browser" | "published";
}

/** li(x) − π(x) at a point: from the published table at published points, else from li(x). */
export function gapAt(point: CountPoint): number {
  if (point.source === "published") {
    const exponent = powerOfTenExponent(point.x);
    if (exponent !== null) return Number(PUBLISHED_LI_GAPS[exponent]);
  }
  return logarithmicIntegral(point.x) - Number(point.count);
}

/** The published counts beyond `countedUpTo`, as points. */
export function publishedPointsBeyond(countedUpTo: bigint): CountPoint[] {
  return PUBLISHED_PRIME_COUNTS.flatMap((count, exponent) => {
    const x = 10n ** BigInt(exponent);
    return exponent >= 1 && x > countedUpTo ? [{ x, count, source: "published" as const }] : [];
  });
}

// ── geometry: both panels share the x axis ───────────────────────────────

export const CHART_WIDTH = 400;
export const PANEL_HEIGHT = 200;
export const CHART_MARGIN = { left: 40, right: 16, top: 8, bottom: 24 } as const; // room for the last x label
/** log₁₀ x from 10¹ to 10³⁰ along the bottom. */
export const X_RANGE = [1, 30] as const;
/** log₁₀ π(x) in the top panel, and log₁₀ of the gap in the bottom one. */
export const COUNT_RANGE = [0, 28] as const;
export const GAP_RANGE = [0, 16] as const;

/** log₁₀ of a positive number of any size (a BigInt past 2^1024 included). */
export function log10Of(value: number | bigint): number {
  if (typeof value === "number") return Math.log10(value);
  const digits = value.toString();
  if (digits.length <= 15) return Math.log10(Number(value));
  return Math.log10(Number(digits.slice(0, 15))) + digits.length - 15;
}

function scale(value: number, [low, high]: readonly [number, number], from: number, to: number): number {
  return from + ((value - low) / (high - low)) * (to - from);
}

/** Where log₁₀ x falls across the plot, in the SVG's units. */
export function xPosition(log10X: number): number {
  return scale(log10X, X_RANGE, CHART_MARGIN.left, CHART_WIDTH - CHART_MARGIN.right);
}

/** Where log₁₀ y falls up the plot, for a panel with `range`. */
export function yPosition(log10Y: number, range: readonly [number, number]): number {
  return scale(log10Y, range, PANEL_HEIGHT - CHART_MARGIN.bottom, CHART_MARGIN.top);
}

/** An SVG path through points given as [log₁₀ x, log₁₀ y], rounded to 0.1 so the markup stays small. */
export function pathThrough(points: readonly (readonly [number, number])[], range: readonly [number, number]): string {
  return points
    .map(([log10X, log10Y], index) => `${index === 0 ? "M" : "L"}${xPosition(log10X).toFixed(1)} ${yPosition(log10Y, range).toFixed(1)}`)
    .join("");
}

/** li(x) (top panel) or Schoenfeld's bound (bottom), as [log₁₀ x, log₁₀ y] from 10^from to 10^to, 4 points a decade. */
export function curvePoints(curve: "li" | "bound", from: number, to: number): [number, number][] {
  const points: [number, number][] = [];
  for (let step = from * 4; step <= to * 4; step++) {
    const x = 10 ** (step / 4);
    points.push([step / 4, Math.log10(curve === "li" ? logarithmicIntegral(x) : schoenfeldBound(x))]);
  }
  return points;
}

/** Superscript digits for axis labels: 10²⁹. */
export function superscript(exponent: number): string {
  return String(exponent).replace(/\d/g, (digit) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(digit)]);
}
