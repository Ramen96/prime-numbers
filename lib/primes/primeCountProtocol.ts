// Messages between /riemann-hypothesis's chart and its counting worker
// (primeCount.worker.ts). BigInts cross as they are: structured cloning keeps them.

import type { CountSample } from "./primeCounting.ts";

export type PrimeCountRequest =
  /**
   * Count, or carry on counting. The first request says where to start: every
   * prime up to `start` is already counted, `startCount` of them. Counting stops
   * once every prime up to `target` is counted (null: until paused).
   */
  | { type: "count"; start: bigint; startCount: bigint; target: bigint | null }
  /** Stop after the current sieve call; a later "count" carries on from there. */
  | { type: "pause" };

export type PrimeCountResponse =
  /** Samples finished since the last message, and how far the count has got. */
  | { type: "counted"; samples: CountSample[]; countedUpTo: bigint; threads: number }
  | { type: "reached-target"; countedUpTo: bigint }
  /** Memory ran out for the base primes: the count stops here. */
  | { type: "memory-limit"; countedUpTo: bigint }
  /** A count at a power of ten wasn't the published one: nothing after it is shown. */
  | { type: "mismatch"; x: bigint; counted: bigint; published: bigint }
  /** The sieve settled a number other than by sieving, so the count can't be trusted. */
  | { type: "unchecked"; countedUpTo: bigint }
  | { type: "error"; message: string };
