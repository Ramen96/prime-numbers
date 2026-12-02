// The certificate /how-it-works shows in its proofs section (CLAUDE.md, After
// completion 3f): the committed one for 2⁶⁰⁷ − 1, found by the site's own prover
// (npm run prove:listed). Server only. It's checked again here, by the site's
// own checker, every time the page is built: a certificate that doesn't prove its
// prime stops the build, so the page never shows made-up or broken data.

import { readFileSync } from "node:fs";
import { certificateFromJson } from "./certificateExport.ts";
import { certificatePathFor } from "./listedAnswers.ts";
import { checkCertificate, type CertificateStep } from "./primes/primalityCertificate.ts";

/** 2⁶⁰⁷ − 1, a 183-digit Mersenne prime. */
export const SHOWCASE_PRIME = 2n ** 607n - 1n;

let loaded: { prime: bigint; steps: CertificateStep[] } | null = null;

export function showcaseCertificate(path = certificatePathFor(SHOWCASE_PRIME)): { prime: bigint; steps: CertificateStep[] } {
  if (loaded && path === certificatePathFor(SHOWCASE_PRIME)) return loaded;
  const { prime, steps } = certificateFromJson(readFileSync(path, "utf8"));
  if (prime !== SHOWCASE_PRIME) throw new Error(`The showcase certificate is for ${prime}, not 2^607 − 1.`);
  const check = checkCertificate(prime, steps);
  if (!check.valid) throw new Error(`The showcase certificate doesn't prove 2^607 − 1: ${check.reason} (at ${check.number}).`);
  if (path === certificatePathFor(SHOWCASE_PRIME)) loaded = { prime, steps };
  return { prime, steps };
}
