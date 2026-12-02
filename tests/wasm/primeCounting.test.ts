// Counting primes for /riemann-hypothesis (WasmSieve.countPrimes, PrimeCounter),
// on both shipped builds: the counts agree with findPrimes call for call, and
// counting from 1 gives the published π(10ⁿ) up to 10⁸ (Requirement A4).

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import { PUBLISHED_PRIME_COUNTS } from "../../lib/primeCountChart.ts";
import { COUNT_BATCH, PrimeCounter, type CountSample } from "../../lib/primes/primeCounting.ts";
import { rawExportsOf, THREADED_INITIAL_MEMORY_BYTES, type CreateSieveModule } from "../../lib/primes/threadedSieveModule.ts";
import { WasmSieve, type RawSieveExports } from "../../lib/primes/wasmSieve.ts";

function standaloneSieve(): WasmSieve {
  const instance = new WebAssembly.Instance(new WebAssembly.Module(readFileSync("public/sieve.wasm")), {
    env: { emscripten_notify_memory_growth: () => {} },
  });
  const raw = instance.exports as unknown as RawSieveExports;
  raw._initialize?.();
  return new WasmSieve(raw);
}

async function threadedSieve(threads: number): Promise<WasmSieve> {
  const { default: createSieveModule } = (await import(pathToFileURL("public/sieve-threads/sieve.mjs").href)) as { default: CreateSieveModule };
  const wasmMemory = new WebAssembly.Memory({ initial: THREADED_INITIAL_MEMORY_BYTES / 65_536, maximum: (2 * 2 ** 30) / 65_536, shared: true });
  const sieveModule = await createSieveModule({ wasmMemory, sieveHelperThreads: threads - 1 });
  assert.equal(sieveModule._sieve_start_helpers(threads - 1), threads - 1);
  return new WasmSieve(rawExportsOf(sieveModule));
}

for (const [label, makeSieve] of [
  ["sieve.wasm", async () => standaloneSieve()],
  ["the threaded build, 4 threads", () => threadedSieve(4)],
] as const) {
  describe(`counting primes, ${label}`, () => {
    it("counts what findPrimes finds, the last prime and every limit included, across window and limb edges", async () => {
      const sieve = await makeSieve();
      for (const from of [1n, 65_000n, 10n ** 6n, 2n ** 32n - 5000n, 10n ** 12n]) {
        const primes = sieve.findPrimes("next", from, COUNT_BATCH).primes;
        const limits = [from, primes[0] - 1n, primes[0], primes[100], primes[4095] + 1n, primes.at(-1)!, primes.at(-1)! + 10n ** 9n];
        const tally = sieve.countPrimes(from, COUNT_BATCH, limits);
        assert.equal(tally.found, primes.length, `from ${from}`);
        assert.equal(tally.last, primes.at(-1));
        assert.deepEqual(tally.atOrBelow, limits.map((limit) => primes.filter((prime) => prime <= limit).length), `from ${from}`);
        assert.equal(tally.uncheckedCount, 0);
        assert.equal(tally.reachedMemoryLimit, false);
      }
    });

    it("counts from 1 to 10⁸ exactly: every power of ten is the published count", async () => {
      const counter = new PrimeCounter(await makeSieve());
      const samples: CountSample[] = [];
      while (counter.countedUpTo < 10n ** 8n) {
        const step = counter.step();
        assert.equal(step.kind, "counted");
        if (step.kind === "counted") samples.push(...step.samples);
      }
      for (let exponent = 1; exponent <= 8; exponent++) {
        const sample = samples.find(({ x }) => x === 10n ** BigInt(exponent));
        assert.equal(sample?.count, PUBLISHED_PRIME_COUNTS[exponent], `π(10^${exponent})`);
      }
      assert.equal(samples.length, new Set(samples.map(({ x }) => x)).size);
    });
  });
}
