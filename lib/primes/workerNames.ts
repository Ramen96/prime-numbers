// Names given to the app's workers (the `name` option of `new Worker`, seen
// inside as `self.name`). They label the workers in DevTools, and let the e2e
// tests tell them apart: Turbopack starts every worker through the same loader
// script, and production chunk names are hashes, so a worker's URL doesn't say
// what it is. (Sieve threads are Emscripten's, named "em-pthread".)

/** The worker that owns the sieve: one per calculation, started by the page. */
export const PRIME_WORKER_NAME = "primes";

/** A Miller–Rabin worker, started inside the prime worker (verificationPool.ts). */
export const VERIFICATION_WORKER_NAME = "verification";

/** The random-prime page's certificate checker (useCertificateCheck.ts): one per check. */
export const CERTIFICATE_CHECK_WORKER_NAME = "certificate-check";

/** The prime checker's worker (/is-prime, usePrimeCheck.ts), started on the first check. */
export const PRIME_CHECK_WORKER_NAME = "prime-check";

/** The GPU worker, started inside the prime or checker worker the first time a request asks for the GPU (remoteGpuStripper.ts). */
export const GPU_STRIPPING_WORKER_NAME = "gpu-stripping";

/** /riemann-hypothesis's prime-counting worker (usePrimeCount.ts), started when the chart comes into view. */
export const PRIME_COUNT_WORKER_NAME = "prime-count";
