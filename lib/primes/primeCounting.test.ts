import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { COUNT_BATCH, PrimeCounter, type CountingSieve, type CountSample } from "./primeCounting.ts";
import { primalityTableBelow } from "./sieveOfEratosthenes.ts";
import type { PrimeTally } from "./wasmSieve.ts";

const LIMIT = 10_000_000;
const isPrime = primalityTableBelow(LIMIT + 1_000_000);

/** A stand-in for WasmSieve.countPrimes, from the plain sieve: the next `count` primes after `from`. */
function standInSieve(options: { skip?: bigint; memoryAfter?: bigint } = {}): CountingSieve {
  return {
    countPrimes(from: bigint, count: number, limits: readonly bigint[]): PrimeTally {
      const primes: number[] = [];
      for (let candidate = Number(from) + 1; primes.length < count && candidate < isPrime.length; candidate++) {
        if (options.memoryAfter !== undefined && BigInt(candidate) > options.memoryAfter) break;
        if (isPrime[candidate] && BigInt(candidate) !== options.skip) primes.push(candidate);
      }
      const reachedMemoryLimit = options.memoryAfter !== undefined && primes.length < count;
      return {
        found: primes.length,
        last: primes.length > 0 ? BigInt(primes[primes.length - 1]) : null,
        atOrBelow: limits.map((limit) => primes.filter((prime) => BigInt(prime) <= limit).length),
        reachedMemoryLimit,
        uncheckedCount: 0,
      };
    },
  };
}

/** Counts until every prime up to `upTo` is counted, keeping every sample. */
function countUpTo(counter: PrimeCounter, upTo: bigint): CountSample[] {
  const samples: CountSample[] = [];
  while (counter.countedUpTo < upTo) {
    const step = counter.step();
    assert.equal(step.kind, "counted", JSON.stringify(step, (_, value) => (typeof value === "bigint" ? String(value) : value)));
    if (step.kind === "counted") samples.push(...step.samples);
  }
  return samples;
}

describe("PrimeCounter", () => {
  it("counts exactly: every sample up to 10⁷ matches the plain sieve, and the powers of ten the published counts", () => {
    const samples = countUpTo(new PrimeCounter(standInSieve()), 10n ** 7n);
    let running = 0;
    let next = 0;
    for (let value = 0; value <= LIMIT && next < samples.length; value++) {
      running += isPrime[value];
      if (BigInt(value) === samples[next].x) assert.equal(samples[next++].count, BigInt(running), `π(${value})`);
    }
    assert.equal(next, samples.length);
    assert.deepEqual(
      samples.filter(({ x }) => /^10*$/.test(String(x))).map(({ x, count }) => [x, count]),
      [[10n, 4n], [100n, 25n], [1000n, 168n], [10_000n, 1229n], [100_000n, 9592n], [1_000_000n, 78498n], [10_000_000n, 664579n]],
    );
    // 20 a decade, none skipped even where one batch spans several decades (from 10 to 10⁷)
    assert.ok(samples.length >= 6 * 20 - 10, `${samples.length} samples`);
    assert.deepEqual([...new Set(samples.map(({ x }) => x))].length, samples.length);
  });

  it("carries on from a count made earlier", () => {
    const fresh = countUpTo(new PrimeCounter(standInSieve()), 3_000_000n).filter(({ x }) => x > 1_000_000n);
    const resumed = countUpTo(new PrimeCounter(standInSieve(), 1_000_000n, 78498n), 3_000_000n);
    assert.deepEqual(resumed, fresh);
  });

  it("stops at a power of ten whose count isn't the published one (a skipped prime)", () => {
    const counter = new PrimeCounter(standInSieve({ skip: 999_983n }));
    let step;
    do step = counter.step();
    while (step.kind === "counted");
    assert.deepEqual(step, { kind: "mismatch", x: 1_000_000n, counted: 78497n, published: 78498n });
  });

  it("stops where memory runs out, every sample before it kept", () => {
    const counter = new PrimeCounter(standInSieve({ memoryAfter: 500_000n }));
    const samples: CountSample[] = [];
    let step;
    do {
      step = counter.step();
      if (step.kind === "counted") samples.push(...step.samples);
    } while (step.kind === "counted");
    assert.equal(step.kind, "memory-limit");
    assert.ok(samples.length > 0 && samples.every(({ x }) => x <= 500_000n));
    assert.equal(counter.total, 41538n, "π(500,000)"); // every prime up to the stop is counted
  });

  it("refuses a count with anything settled other than by sieving", () => {
    const sieve: CountingSieve = {
      countPrimes: (from, count, limits) => ({ ...standInSieve().countPrimes(from, count, limits), uncheckedCount: 1 }),
    };
    assert.equal(new PrimeCounter(sieve).step().kind, "unchecked");
  });

  it("asks for full batches", () => {
    let asked = 0;
    const sieve: CountingSieve = {
      countPrimes: (from, count, limits) => ((asked = count), standInSieve().countPrimes(from, count, limits)),
    };
    new PrimeCounter(sieve).step();
    assert.equal(asked, COUNT_BATCH);
  });
});
