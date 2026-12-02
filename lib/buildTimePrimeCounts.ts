// The prime counts drawn into /riemann-hypothesis's chart when the site is built
// (server only): the shipped sieve.wasm in Node, the same PrimeCounter the browser
// uses, up to BUILD_COUNT_LIMIT. Every power of ten is checked against the
// published count on the way, and anything else stops the build.

import { readFileSync } from "node:fs";
import path from "node:path";
import { BUILD_COUNT_LIMIT } from "./primeCountChart.ts";
import { PrimeCounter, type CountSample } from "./primes/primeCounting.ts";
import { WasmSieve, type RawSieveExports } from "./primes/wasmSieve.ts";

let counted: CountSample[] | null = null;

/** Every sample up to BUILD_COUNT_LIMIT, counted once per process. */
export function buildTimePrimeCounts(): CountSample[] {
  if (counted) return counted;
  const instance = new WebAssembly.Instance(new WebAssembly.Module(readFileSync(path.join(process.cwd(), "public", "sieve.wasm"))), {
    env: { emscripten_notify_memory_growth: () => {} },
  });
  const raw = instance.exports as unknown as RawSieveExports;
  raw._initialize?.();
  const counter = new PrimeCounter(new WasmSieve(raw));
  const samples: CountSample[] = [];
  while (counter.countedUpTo < BUILD_COUNT_LIMIT) {
    const step = counter.step();
    if (step.kind !== "counted") throw new Error(`Counting primes for /riemann-hypothesis stopped: ${step.kind}.`);
    samples.push(...step.samples.filter(({ x }) => x <= BUILD_COUNT_LIMIT));
  }
  counted = samples;
  return counted;
}
