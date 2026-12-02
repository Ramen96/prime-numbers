import { chainStars, chainSummary } from "@/lib/certificateChart";
import { tourStops } from "@/lib/certificateTour";
import type { CertificateStep } from "@/lib/primes/primalityCertificate";
import { CertificateExplorer } from "./CertificateExplorer";
import { CertificateStarChart } from "./CertificateStarChart";
import { CertificateSteps } from "./CertificateSteps";

interface Props {
  prime: bigint;
  steps: CertificateStep[];
}

/**
 * A real certificate in /how-it-works' proofs section (CLAUDE.md, After
 * completion 3f). For now the static view, built into the HTML: the chain as a
 * star chart, a line about it, and every step in full. The 3D view (three.js,
 * loaded only when this is on screen) comes later and starts from the same chart.
 */
export function CertificateView({ prime, steps }: Props) {
  const stars = chainStars(steps);
  return (
    <figure className="my-6" data-testid="certificate-view">
      <p className="mb-0! font-semibold">{chainSummary(stars)}</p>
      <CertificateExplorer steps={steps} primeName="2⁶⁰⁷ − 1">
        <CertificateStarChart stars={stars} />
      </CertificateExplorer>
      <figcaption className="text-sm text-muted">
        Each star is one number in the chain, from 2⁶⁰⁷ − 1 down; its size shows how many digits it has. Each line
        joins a number to the next one down: the <em>q</em> its step points to, which the next step then proves. The
        last star is proven by Miller–Rabin, not by a curve.
      </figcaption>
      {/* the tour's lesson without the pictures: in the HTML, for screen readers and without JavaScript or WebGL */}
      <details className="my-4" data-testid="tour-in-words">
        <summary className="cursor-pointer py-2 font-semibold">The tour, in words</summary>
        <ol>
          {tourStops(stars, "2⁶⁰⁷ − 1").map((stop) => (
            <li key={stop.title}>
              <strong>{stop.title}.</strong> {stop.caption}
            </li>
          ))}
        </ol>
      </details>
      <CertificateSteps prime={prime} steps={steps} headingLevel={3} />
    </figure>
  );
}
