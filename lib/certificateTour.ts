// The guided tour of a certificate chain (/how-it-works' 3D view; CLAUDE.md, After
// completion 3f): nine stops, each a place for the camera and a caption, built from
// the real certificate so every figure in a caption is the certificate's own. Kept
// apart from three.js and React so the captions can be tested, and so the page can
// print the whole tour in words in its HTML.

import type { ChainStar } from "./certificateChart.ts";

/** Where a stop puts the camera, and what it shows (certificateScene.ts). */
export type TourView =
  | { kind: "overview" }
  | { kind: "star"; index: number }
  | { kind: "torus"; index: number } // the step opened, only the torus, built by gluing a flat grid
  | { kind: "ring"; index: number }
  | { kind: "check"; index: number }
  | { kind: "link"; index: number }
  | { kind: "descend" }
  | { kind: "last" };

export interface TourStop {
  view: TourView;
  title: string;
  caption: string;
}

/** ⌊value^(1/k)⌋ for a whole number of any size, by Newton's method in BigInt. */
export function integerRoot(value: bigint, k: number): bigint {
  if (value < 2n) return value;
  const power = BigInt(k);
  let estimate = 1n << BigInt(Math.ceil(value.toString(2).length / k));
  for (;;) {
    const better = ((power - 1n) * estimate + value / estimate ** (power - 1n)) / power;
    if (better >= estimate) break;
    estimate = better;
  }
  while (estimate ** power > value) estimate--;
  while ((estimate + 1n) ** power <= value) estimate++;
  return estimate;
}

/**
 * How many digits the whole part of (N^¼ + 1)² has, or null if that can't be
 * told without more precision. With t = ⌊N^¼⌋, (t + 1)² ≤ (N^¼ + 1)² < (t + 2)²,
 * so if both bounds have the same number of digits, that's the answer.
 */
export function hasseBoundDigits(n: bigint): number | null {
  const t = integerRoot(n, 4);
  const low = ((t + 1n) ** 2n).toString().length;
  const high = ((t + 2n) ** 2n - 1n).toString().length;
  return low === high ? low : null;
}

/** "183 digits, 178, 168, … 30": the steps' N, shrinking. */
const digitList = (stars: readonly ChainStar[]) => {
  const counts = stars.slice(0, -1).map((star) => star.digits);
  return `${counts[0]} digits, ${counts.slice(1, 3).join(", ")}, … ${counts[counts.length - 1]}`;
};

/**
 * The nine stops, from the chain's stars (lib/certificateChart.ts). The step shown
 * up close is the first one: the prime itself, with its curve and point.
 */
export function tourStops(stars: readonly ChainStar[], primeName: string): TourStop[] {
  const first = stars[0];
  const step = first.step!;
  const qDigits = step.orderPrime.toString().length;
  const boundDigits = hasseBoundDigits(step.number);
  const bound = boundDigits === null ? "" : `, which has ${boundDigits}`;
  const last = stars[stars.length - 1];
  return [
    {
      view: { kind: "overview" },
      title: "The constellation",
      caption: `This is a real certificate for ${primeName}, a ${first.digits}-digit prime. Each star is one number in the chain; the higher a star, the more digits it has.`,
    },
    {
      view: { kind: "star", index: 0 },
      title: "The first star",
      caption: `To prove this ${first.digits}-digit number N prime, the prover found an elliptic curve and a point Q on it, working modulo N.`,
    },
    {
      view: { kind: "torus", index: 0 },
      title: "What an elliptic curve is",
      caption:
        "Over the complex numbers, every elliptic curve is built the same way: take a flat parallelogram, glue one pair of opposite edges to make a tube, then the other pair to close it into a torus. It’s the same for every step. The 3D donut is a picture of that gluing, not the curve’s exact geometry, and Q isn’t on it.",
    },
    {
      view: { kind: "ring", index: 0 },
      title: "Q and its order",
      caption: "Modulo N, the curve is a finite set of points. Adding Q to itself, again and again, comes back to the start after exactly q steps: Q has order q.",
    },
    {
      view: { kind: "check", index: 0 },
      title: "The check",
      caption: `Here q has ${qDigits} digits, far more than (N^¼ + 1)²${bound}. If q is prime, that’s enough to make N prime. So proving N comes down to proving q.`,
    },
    {
      view: { kind: "link", index: 0 },
      title: "The next star down",
      caption: "And q is the next star down. The same idea proves it, with a new curve and a new point.",
    },
    {
      view: { kind: "descend" },
      title: "Down the chain",
      caption: `Step after step, the numbers shrink: ${digitList(stars)}.`,
    },
    {
      view: { kind: "last" },
      title: "The end of the chain",
      caption: `This last number has ${last.digits} digits, below 3.3 × 10²⁴, where Miller–Rabin with 13 bases is a proof on its own. The chain ends here, and so ${primeName} is proven prime.`,
    },
    {
      view: { kind: "overview" },
      title: "Your turn",
      caption: "Now fly around yourself: fly up to any star to open its step.",
    },
  ];
}
