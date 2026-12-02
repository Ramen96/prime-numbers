// Counting primes for /riemann-hypothesis's chart (CLAUDE.md, After completion 2d).
// The full sieve only: every number is settled by crossing off, never by a
// probable-prime test, so a count is exact, and the only limit on how far it
// goes is memory for the base primes (the accepted limit; rule 2). Each count at
// a power of ten is compared with the published one, which catches a skipped or
// extra prime anywhere below it (Requirement A4); a difference stops the count.

import { PUBLISHED_PRIME_COUNTS, powerOfTenExponent, samplePoints } from "../primeCountChart.ts";
import type { PrimeTally } from "./wasmSieve.ts";

/** What the counter needs from the sieve (WasmSieve, or a stand-in in tests). */
export interface CountingSieve {
  countPrimes(from: bigint, count: number, limits: readonly bigint[]): PrimeTally;
}

/** A finished sample: exactly `count` primes are at or below `x`. */
export interface CountSample {
  x: bigint;
  count: bigint;
}

/** Primes per sieve call: sieve.c's most (MAX_BATCH), so calls stay few. */
export const COUNT_BATCH = 8192;

/**
 * Samples are kept ready at least this far ahead (and ten times past the count):
 * a batch can never reach past them, since from 1 one batch ends near 84,000, and
 * further out a batch spans far less than a doubling.
 */
const SAMPLES_AT_LEAST_UP_TO = 10n ** 6n;

export type CountStep =
  | { kind: "counted"; samples: CountSample[]; countedUpTo: bigint }
  | { kind: "memory-limit"; countedUpTo: bigint }
  | { kind: "mismatch"; x: bigint; counted: bigint; published: bigint }
  | { kind: "unchecked"; countedUpTo: bigint };

/**
 * Counts the primes from `start` up (a count already made below it, `startCount`,
 * carries on), one sieve call per step, and finishes each sample point once the
 * count has passed it.
 */
export class PrimeCounter {
  readonly #sieve: CountingSieve;
  /** Every prime at or below this is counted. */
  #countedUpTo: bigint;
  #total: bigint;
  /** Samples not yet passed, ascending; more are added a decade at a time. */
  #pending: bigint[] = [];
  #samplesUpTo: bigint;

  constructor(sieve: CountingSieve, start = 1n, startCount = 0n) {
    this.#sieve = sieve;
    this.#countedUpTo = start;
    this.#total = startCount;
    this.#samplesUpTo = start;
    this.#addSamples();
  }

  get countedUpTo(): bigint {
    return this.#countedUpTo;
  }

  get total(): bigint {
    return this.#total;
  }

  /** Sample points a decade at a time, far enough ahead that no batch passes the last one. */
  #addSamples(): void {
    while (this.#samplesUpTo < SAMPLES_AT_LEAST_UP_TO || this.#samplesUpTo < this.#countedUpTo * 10n) {
      const next = this.#samplesUpTo * 10n;
      this.#pending.push(...samplePoints(next, this.#samplesUpTo + 1n));
      this.#samplesUpTo = next;
    }
  }

  /** One sieve call: up to COUNT_BATCH more primes counted, and the samples they pass. */
  step(): CountStep {
    const limits = this.#pending;
    const tally = this.#sieve.countPrimes(this.#countedUpTo, COUNT_BATCH, limits);
    if (tally.uncheckedCount !== 0) return { kind: "unchecked", countedUpTo: this.#countedUpTo };
    if (tally.found === 0 || tally.last === null) {
      return tally.reachedMemoryLimit
        ? { kind: "memory-limit", countedUpTo: this.#countedUpTo }
        : { kind: "unchecked", countedUpTo: this.#countedUpTo };
    }
    const last = tally.last;
    // never happens (see SAMPLES_AT_LEAST_UP_TO), but a sample passed without being asked about would be lost
    if (last > this.#samplesUpTo) return { kind: "unchecked", countedUpTo: this.#countedUpTo };
    // a sample at or below the batch's last prime is passed: every prime up to it is counted
    const samples: CountSample[] = [];
    for (let index = 0; index < limits.length && limits[index] <= last; index++) {
      const count = this.#total + BigInt(tally.atOrBelow[index]);
      const exponent = powerOfTenExponent(limits[index]);
      if (exponent !== null && exponent < PUBLISHED_PRIME_COUNTS.length && PUBLISHED_PRIME_COUNTS[exponent] !== count)
        return { kind: "mismatch", x: limits[index], counted: count, published: PUBLISHED_PRIME_COUNTS[exponent] };
      samples.push({ x: limits[index], count });
    }
    this.#pending.splice(0, samples.length);
    this.#total += BigInt(tally.found);
    this.#countedUpTo = last;
    this.#addSamples();
    if (tally.reachedMemoryLimit) return { kind: "memory-limit", countedUpTo: this.#countedUpTo };
    return { kind: "counted", samples, countedUpTo: this.#countedUpTo };
  }
}
