// The star chart of a certificate chain (/how-it-works, CLAUDE.md, After
// completion 3f): one star per number in the chain, each step's N and then the
// last q, which Miller–Rabin proves. All of it is literal: a star's place across
// is its place in the chain, its height and its size are its digit count. Shared
// by the static SVG and the 3D view, so both show the same chain.

import type { CertificateStep } from "./primes/primalityCertificate.ts";

export interface ChainStar {
  /** 0 for the prime itself; the last star is the final q. */
  index: number;
  value: bigint;
  digits: number;
  /** The step whose N this is; null for the final q (proven by Miller–Rabin, not by a step). */
  step: CertificateStep | null;
  /** In the chart's units: across, the place in the chain; up, the digit count. */
  x: number;
  y: number;
  /** In proportion to the digit count (from a small minimum): the one literal thing about a star's look. */
  radius: number;
}

export const STAR_CHART_WIDTH = 400;
export const STAR_CHART_HEIGHT = 200;
/** Room for the axes' labels. */
export const STAR_CHART_MARGIN = { left: 34, right: 12, top: 12, bottom: 34 } as const;
const SMALLEST_RADIUS = 2;
const LARGEST_RADIUS = 8;

/** The digit axis runs from 0 to the first multiple of 50 at or above the largest number's digits. */
export function digitAxisTop(largestDigits: number): number {
  return Math.max(50, Math.ceil(largestDigits / 50) * 50);
}

/**
 * Every number in the chain, from the prime down: each step's N, then the last
 * step's q. Laid out literally: across, its place in the chain (1 to the count);
 * up, its digits, on an axis from 0. So the slope is the chain getting shorter.
 */
export function chainStars(steps: readonly CertificateStep[]): ChainStar[] {
  const values: { value: bigint; step: CertificateStep | null }[] = [
    ...steps.map((step) => ({ value: step.number, step })),
    { value: steps[steps.length - 1].orderPrime, step: null },
  ];
  const largestDigits = values[0].value.toString().length;
  const top = digitAxisTop(largestDigits);
  const { left, right, top: marginTop, bottom } = STAR_CHART_MARGIN;
  const width = STAR_CHART_WIDTH - left - right;
  const height = STAR_CHART_HEIGHT - marginTop - bottom;
  return values.map(({ value, step }, index) => {
    const digits = value.toString().length;
    return {
      index,
      value,
      digits,
      step,
      x: left + (values.length === 1 ? 0.5 : index / (values.length - 1)) * width,
      y: marginTop + (1 - digits / top) * height,
      radius: SMALLEST_RADIUS + (LARGEST_RADIUS - SMALLEST_RADIUS) * (digits / largestDigits),
    };
  });
}

/** One line about the whole chain, for the page and for screen readers. */
export function chainSummary(stars: readonly ChainStar[]): string {
  const steps = stars.length - 1;
  return `${steps} steps, from ${stars[0].digits} digits down to a ${stars[stars.length - 1].digits}-digit prime that Miller–Rabin proves.`;
}

/** What the 3D view says about the chosen number (to everyone, and to screen readers as it changes). */
export function starDescription(star: ChainStar, count: number): string {
  const place = `Number ${star.index + 1} of ${count}`;
  if (!star.step) return `${place}: the last one, ${star.digits} digits, proven prime by Miller–Rabin, so it needs no curve.`;
  return `${place}: N of step ${star.index + 1}, ${star.digits} digits; its step points to a ${star.step.orderPrime.toString().length}-digit q.`;
}

// ── the 3D view's quality (certificateScene.ts) ──

export type SceneQuality = "full" | "light";

/** What's known about the device before drawing anything. */
export interface DeviceHints {
  cores: number | undefined;
  memoryGiB: number | undefined;
  /** WebGL's renderer name, where the browser gives it (WEBGL_debug_renderer_info). */
  renderer: string | undefined;
}

/** Frames slower than this on average over the first FRAMES_TO_JUDGE drop to light quality for good. */
export const SLOW_FRAME_MS = 25;
export const FRAMES_TO_JUDGE = 60;

/**
 * Where the 3D view starts: light (no bloom, fewer background stars, no nebula) on a
 * device that hints at being weak (few cores, little memory), or when WebGL runs in
 * software; full otherwise, phones included (the developer, 2026-12-01: a narrow
 * screen alone isn't a reason). Full drops to light later if its frames turn out
 * slow (certificateScene.ts). The thresholds are first guesses, for real devices.
 */
export function initialQuality({ cores, memoryGiB, renderer }: DeviceHints, softwareNames: readonly string[]): SceneQuality {
  if (renderer && softwareNames.some((name) => renderer.toLowerCase().includes(name))) return "light";
  if (cores !== undefined && cores <= 4) return "light";
  if (memoryGiB !== undefined && memoryGiB <= 4) return "light";
  return "full";
}
