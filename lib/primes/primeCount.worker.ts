/// <reference lib="webworker" />
// The prime-counting worker for /riemann-hypothesis's chart (CLAUDE.md, After
// completion 2d): the site's own sieve (threaded where it can start), counting
// only, through PrimeCounter. Started by the page when the chart comes into view,
// ended when the page goes.

import { loadSieve } from "./loadSieve.ts";
import { PrimeCounter, type CountSample } from "./primeCounting.ts";
import type { PrimeCountRequest, PrimeCountResponse } from "./primeCountProtocol.ts";
import { NO_SIEVE_PRIME_CAP } from "./wasmSieve.ts";

declare const self: DedicatedWorkerGlobalScope;

/** Samples go to the page at most this often, so it redraws a few times a second. */
const REPORT_INTERVAL_MS = 250;
/** Sieve calls between looks at the message queue: each is a few milliseconds at most. */
const STEPS_BETWEEN_YIELDS = 4;

const loaded = loadSieve().then(({ sieve, threads }) => {
  // the full sieve only: a count is exact only if every number is crossed off or not (primeCounting.ts)
  sieve.setSievePrimeCap(NO_SIEVE_PRIME_CAP);
  sieve.setProbablePrimesAllowed(false);
  return { sieve, threads };
});

let counter: PrimeCounter | null = null;
let target: bigint | null = null;
let running = false;

function send(response: PrimeCountResponse): void {
  self.postMessage(response);
}

const yieldToMessages = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

async function run(): Promise<void> {
  const { sieve, threads } = await loaded;
  counter ??= new PrimeCounter(sieve, pendingStart.start, pendingStart.count);
  let unsent: CountSample[] = [];
  let lastReport = performance.now();
  const report = () => {
    send({ type: "counted", samples: unsent, countedUpTo: counter!.countedUpTo, threads });
    unsent = [];
    lastReport = performance.now();
  };
  while (running) {
    for (let step = 0; step < STEPS_BETWEEN_YIELDS && running; step++) {
      const result = counter.step();
      if (result.kind !== "counted") {
        running = false;
        report();
        if (result.kind === "mismatch") send({ type: "mismatch", x: result.x, counted: result.counted, published: result.published });
        else send({ type: result.kind, countedUpTo: result.countedUpTo });
        return;
      }
      unsent.push(...result.samples);
      if (target !== null && counter.countedUpTo >= target) {
        running = false;
        report();
        send({ type: "reached-target", countedUpTo: counter.countedUpTo });
        return;
      }
    }
    if (performance.now() - lastReport >= REPORT_INTERVAL_MS) report();
    await yieldToMessages();
  }
  report(); // paused: what's counted so far
}

let pendingStart = { start: 1n, count: 0n };

self.onmessage = (event: MessageEvent<PrimeCountRequest>) => {
  const request = event.data;
  if (request.type === "pause") {
    running = false;
    return;
  }
  if (counter === null) pendingStart = { start: request.start, count: request.startCount };
  target = request.target;
  if (running) return;
  running = true;
  run().catch((error: unknown) => {
    running = false;
    send({ type: "error", message: error instanceof Error ? error.message : String(error) });
  });
};
