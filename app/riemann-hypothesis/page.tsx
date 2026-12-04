import Link from "next/link";
import { buildTimePrimeCounts } from "@/lib/buildTimePrimeCounts";
import { pageMetadata } from "@/lib/pageMetadata";
import { AUTHOR_NAME, AUTHOR_URL, SITE_URL } from "@/lib/site";
import { Article } from "../components/Article";
import { Callout } from "../components/Callout";
import { KeyFigure } from "../components/KeyFigure";
import { ApplyDepthScript } from "../components/ApplyDepthScript";
import { DepthSection } from "../components/DepthSection";
import { DepthSwitch } from "../components/DepthSwitch";
import { JsonLd } from "../components/JsonLd";
import { PrimeCountChart } from "../components/PrimeCountChart";

// The Riemann hypothesis and the primes (CLAUDE.md, After completion 2d), in the
// same layered depth as /how-it-works. Accuracy first: every fact here is from a
// source listed at the end and read for this page; the status line is dated and
// kept up to date by hand.

const PAGE_PATH = "/riemann-hypothesis";
const PAGE_TITLE = "The Riemann hypothesis and the primes: the 2026 proof and the prime count";
const PAGE_HEADLINE = "The Riemann hypothesis and the primes";
const PAGE_DESCRIPTION =
  "What the Riemann hypothesis says, why it matters for counting primes, what the computer-checked proof announced in November 2026 does and doesn’t settle, and a live chart of π(x) against li(x) under Schoenfeld’s bound.";
/** When the proof's status below was last checked against its sources. */
const STATUS_CHECKED = "26 November 2026";

export const metadata = pageMetadata({
  title: `${PAGE_TITLE} | Every Prime Number`,
  description: PAGE_DESCRIPTION,
  path: PAGE_PATH,
});

const ARTICLE_DATA = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: PAGE_HEADLINE,
  description: PAGE_DESCRIPTION,
  url: `${SITE_URL}${PAGE_PATH}`,
  author: { "@type": "Person", name: AUTHOR_NAME, url: AUTHOR_URL },
};

const SECTIONS = [
  { id: "prime-count-chart", title: "The primes against the estimate" },
  { id: "what-is-the-riemann-hypothesis", title: "What the Riemann hypothesis says" },
  { id: "riemann-hypothesis-and-primes", title: "Why it matters for primes" },
  { id: "the-2026-proof", title: "The 2026 proof: what it is, and what it isn’t yet" },
  { id: "schoenfelds-bound", title: "What the proof means for the error bar" },
  { id: "li-on-this-site", title: "How it connects to this site’s estimates" },
  { id: "sources", title: "Sources" },
] as const;

function titleOf(id: (typeof SECTIONS)[number]["id"]): string {
  return SECTIONS.find((candidate) => candidate.id === id)!.title;
}

/** Every source the page relies on, with what it's used for. */
const SOURCES = [
  {
    href: "https://alpo.ge/remark.pdf",
    text: "Levent Alpöge, “Remark”, 20 November 2026: the announcement, and what it claims.",
  },
  {
    href: "https://leanprover-community.github.io/blog/posts/riemann-hypothesis/",
    text: "Lean FRO and Mathlib Initiative, “Lean verification of the Riemann Hypothesis”, 21 November 2026: the certification and its four checks.",
  },
  {
    href: "https://www.scientificamerican.com/article/anthropic-mathematician-claims-to-prove-riemann-hypothesis-most-famous-problem-in-all-of-math/",
    text: "Joseph Howlett, Scientific American, 20 November 2026 (updated 21 November): the report, and the experts quoted.",
  },
  {
    href: "https://terrytao.wordpress.com/2026/11/20/unforced-euler-singularity-unforced-navier-stokes-singularity-and-the-generalized-riemann-hypothesis/",
    text: "Terence Tao, 20 November 2026: “an (enormous) Lean-only proof”.",
  },
  {
    href: "https://math.uwaterloo.ca/~mrubinst/alpoge_claude_grh/",
    text: "Michael Rubinstein’s page, and the working guide (version 2, working draft, 22 November 2026): the guide’s status, and the size of the Lean archive.",
  },
  {
    href: "https://fungrim.org/entry/375afe.html",
    text: "Schoenfeld’s bound, as stated by Fungrim, citing L. Schoenfeld, “Sharper bounds for the Chebyshev functions θ(x) and ψ(x). II”, Mathematics of Computation 30 (1976), 337–360.",
  },
  {
    href: "https://arxiv.org/abs/2109.02249",
    text: "Daniel R. Johnston, “Improving bounds on prime counting functions by partial verification of the Riemann hypothesis” (arXiv 2109.02249): the bound without the hypothesis, from 2,657 to 1.101 × 10²⁶.",
  },
  {
    href: "https://arxiv.org/abs/2004.09765",
    text: "Dave Platt and Tim Trudgian, “The Riemann hypothesis is true up to 3·10¹²” (arXiv 2004.09765); published in the Bulletin of the London Mathematical Society 53 (2021), 792–797.",
  },
  {
    href: "https://en.wikipedia.org/wiki/Riemann_hypothesis",
    text: "Wikipedia, “Riemann hypothesis”: Riemann’s 1859 paper, the Euler product, the zeros, and the explicit formula.",
  },
  {
    href: "https://en.wikipedia.org/wiki/Prime_number_theorem",
    text: "Wikipedia, “Prime number theorem”: von Koch’s 1901 result.",
  },
  {
    href: "https://arxiv.org/abs/math/0604314",
    text: "Robin’s criterion, as stated in arXiv math/0604314.",
  },
  {
    href: "https://arxiv.org/html/1407.1914",
    text: "arXiv 1407.1914: Littlewood’s 1914 theorem, and the sign change below 1.3971 × 10³¹⁶ (Saouter, Trudgian and Demichel).",
  },
  {
    href: "https://mathworld.wolfram.com/SkewesNumber.html",
    text: "MathWorld, “Skewes Number”: Littlewood’s theorem, and the earlier bound of 1.39822 × 10³¹⁶ (Bays and Hudson, 2000).",
  },
  {
    href: "https://oeis.org/A006880",
    text: "OEIS A006880: the published counts of primes below 10ⁿ, to 10²⁹.",
  },
  {
    href: "https://oeis.org/A057752",
    text: "OEIS A057752: the published gaps, li(10ⁿ) − π(10ⁿ) with li rounded.",
  },
] as const;

export default function RiemannHypothesisPage() {
  const built = buildTimePrimeCounts();
  return (
    <Article
      title={PAGE_HEADLINE}
      lead="The Riemann hypothesis is a 167-year-old claim about where the zeros of one function lie. It decides how closely the primes follow the estimate this site uses to label positions in the list. In November 2026 a proof was announced and checked by computer. This page explains what that means and what it doesn’t, and shows the primes staying inside the line it draws."
    >
      <JsonLd data={ARTICLE_DATA} />
      <Callout kind="note">
        <p className="text-sm" data-testid="proof-status">
          Status on {STATUS_CHECKED}: a proof written in the Lean proof language has been checked by computer and
          certified by the Lean FRO and the Mathlib Initiative. No complete human-readable proof has been published or
          refereed yet.
        </p>
      </Callout>
      <DepthSwitch />
      <nav aria-label="On this page" className="my-8 rounded-lg border border-[color-mix(in_oklch,var(--accent-blue)_30%,transparent)] bg-[color-mix(in_oklch,var(--accent-blue)_5%,var(--background))] p-4 text-sm">
        <p className="mb-2! font-semibold">On this page</p>
        <ol>
          {SECTIONS.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`}>{section.title}</a>
            </li>
          ))}
        </ol>
      </nav>

      <DepthSection
        id="prime-count-chart"
        title={titleOf("prime-count-chart")}
        deeper={
          <>
            <p>
              Both axes are logarithmic: each step along them is ten times the last. On those axes the gap and the
              bound both rise along nearly straight lines, because both grow roughly like √<em>x</em>. The space
              between them is the room the primes have left, and they use only a small part of it. At 10¹² the gap
              is 38,263 and the bound about 1.1 million, <KeyFigure>29 times bigger</KeyFigure>. At 10²⁹ the gap is about 4.6 trillion and
              the bound about 840 trillion, <KeyFigure>185 times bigger</KeyFigure>.
            </p>
          </>
        }
        underTheHood={
          <>
            <p>
              Your browser counts with the same sieve that finds the primes for the list, in a background worker. It
              counts each batch without building its primes, and stops at <KeyFigure>10¹⁰</KeyFigure> until you ask for more. Each time the
              count reaches a power of ten, it’s compared with the published value. If they ever differed, the chart
              would stop with an error rather than show a wrong count. The counts below 10⁸ were made when this page
              was built, so the chart is there before anything runs.
            </p>
          </>
        }
        turtles={
          <>
            <p>
              The published counts up to 10²⁹ come from OEIS A006880 and its b-file, credited to David Baugh, with
              the largest values from David Baugh and Kim Walisch. The published gaps come from OEIS A057752, which
              gives li(10ⁿ) − π(10ⁿ) with li rounded to the nearest whole number. Ordinary JavaScript numbers aren’t
              precise enough for li near 10²⁹: they’d be off by hundreds of billions, a real share of a gap of 4.6
              trillion. So the hollow dots use the published gaps, and the site’s own high-precision li is only used
              to check them.
            </p>
          </>
        }
      >
        <p>
          The top chart counts the primes up to <em>x</em>, written π(<em>x</em>), and draws the estimate li(
          <em>x</em>) on the same axes. At this scale the two lines lie on top of each other. The bottom chart zooms
          into the gap between them, li(<em>x</em>) − π(<em>x</em>), and draws above it the largest gap Schoenfeld’s
          bound allows. Filled dots are primes counted by your browser, as you watch. Hollow dots are published
          counts, for sizes no browser could count.
        </p>
        <PrimeCountChart built={built} />
      </DepthSection>

      <DepthSection
        id="what-is-the-riemann-hypothesis"
        title={titleOf("what-is-the-riemann-hypothesis")}
        deeper={
          <>
            <p>
              For <em>s</em> with real part above 1, ζ(<em>s</em>) = 1 + 1/2<sup><em>s</em></sup> + 1/3
              <sup><em>s</em></sup> + 1/4<sup><em>s</em></sup> + …, and Euler showed this equals a product with one
              factor for each prime:
            </p>
            <math display="block">
              <mi>ζ</mi>
              <mo>(</mo>
              <mi>s</mi>
              <mo>)</mo>
              <mo>=</mo>
              <munder>
                <mo>∏</mo>
                <mi>p</mi>
              </munder>
              <mfrac>
                <mn>1</mn>
                <mrow>
                  <mn>1</mn>
                  <mo>−</mo>
                  <msup>
                    <mi>p</mi>
                    <mrow>
                      <mo>−</mo>
                      <mi>s</mi>
                    </mrow>
                  </msup>
                </mrow>
              </mfrac>
            </math>
            <p>
              Riemann extended ζ to every complex number except 1. It’s zero at −2, −4, −6, …, the “trivial” zeros.
              All the others lie in the strip where the real part is between 0 and 1, and the hypothesis says they
              all lie on its centre line. Computers checked the first ones long before any proof. Dave Platt and Tim
              Trudgian showed, by a rigorous computation published in 2021, that every zero up to height 3 × 10¹²
              lies on the line.
            </p>
          </>
        }
        underTheHood={
          <>
            <Callout kind="key-idea">
              <p>
                The zeros and the primes are tied together exactly. Riemann’s explicit formula writes a close relative
                of the prime count (one that also counts prime powers, with weights) as li(<em>x</em>), minus a sum
                with one term for each zero, plus small corrections. Each zero adds a wave whose size grows like{" "}
                <em>x</em> raised to the zero’s real part. A zero with real part ½ adds waves about √<em>x</em> in
                size. A zero further right would add waves that grow faster, and the count would stray further from
                li(<em>x</em>).
              </p>
            </Callout>
          </>
        }
        turtles={
          <>
            <p>
              The hypothesis has many equivalent forms: statements that are true exactly when it is. One is about
              primes alone. It’s equivalent to π(<em>x</em>) − li(<em>x</em>) staying within a constant times √
              <em>x</em> ln <em>x</em> (von Koch, 1901). Another is about divisors: Robin’s criterion, that the sum of
              the divisors of <em>n</em> is less than e<sup>γ</sup> · <em>n</em> · ln ln <em>n</em> for every{" "}
              <em>n</em> above 5,040.
            </p>
          </>
        }
      >
        <p>
          In 1859 Bernhard Riemann studied a function now called the zeta function, ζ(<em>s</em>). It’s built from
          the whole numbers, and through them from the primes. Some inputs make it zero. The Riemann hypothesis says
          that all the interesting ones lie on one straight line: in the language of complex numbers, every one has
          real part <KeyFigure>exactly ½</KeyFigure>.
        </p>
      </DepthSection>

      <DepthSection
        id="riemann-hypothesis-and-primes"
        title={titleOf("riemann-hypothesis-and-primes")}
        deeper={
          <>
            <p>
              Without the hypothesis, nothing as strong was known: by von Koch’s result, a bound that strong would
              itself prove the hypothesis. And about √<em>x</em> is close to the best anyone could hope for:
              Littlewood proved in 1914 that the gap gets large in both directions.
            </p>
          </>
        }
        underTheHood={
          <>
            <p>
              Why √<em>x</em>: in the explicit formula, each zero contributes a wave of size about <em>x</em> to the
              power of its real part, divided by how far the zero is from 0. If every zero has real part ½, every wave
              is about √<em>x</em> in size, and adding them up with care gives √<em>x</em> ln <em>x</em>. A single
              zero with real part above ½ would eventually make waves bigger than that.
            </p>
          </>
        }
        turtles={
          <>
            <p>
              For every <em>x</em> anyone has counted, li(<em>x</em>) is bigger than π(<em>x</em>). It doesn’t stay
              that way: Littlewood proved in 1914 that the difference changes sign infinitely often. Where it first
              does is still unknown. A sign change is known to happen below <KeyFigure>1.3971 × 10³¹⁶</KeyFigure>, far beyond any count. The
              bound holds on both sides of every crossing, since it limits the size of the gap whichever way it
              points.
            </p>
          </>
        }
      >
        <p>
          li(<em>x</em>) is the best simple estimate of how many primes there are up to <em>x</em>. The question is
          how far off it can be. The Riemann hypothesis answers it: by about the square root of <em>x</em>, times a
          small, slowly growing factor. Near a trillion that’s <KeyFigure>about a million</KeyFigure>, out of 37.6 billion primes.
        </p>
      </DepthSection>

      <DepthSection
        id="the-2026-proof"
        title={titleOf("the-2026-proof")}
        deeper={
          <>
            <p>
              Alpöge’s note says the method also proves the Generalized Riemann Hypothesis for Dirichlet L-functions,
              a family of related functions, and that he expects to extend it further. Wider generalizations remain
              unproven.
            </p>
            <p>
              The certification rests on four checks, in the joint statement’s terms: the Lean statement is Mathlib’s
              carefully vetted statement of the hypothesis; the library compiles; it proves exactly that statement,
              compared by two independent tools; and the proof passes several independent proof checkers, including
              Lean’s own kernel.
            </p>
            <p>
              Alpöge wrote that he intends “to write it properly”. A long guide in classical mathematical language is
              under way: “The Alpöge–Claude proof of the Riemann hypothesis explained for the Riemann zeta function”,{" "}
              <KeyFigure>265 pages</KeyFigure>, a working draft dated 22 November 2026, written by Claude, Codex and Gemini at the request of
              Michael Rubinstein. It’s an aid to studying the proof, not a proof itself. It reduces the hypothesis to
              thirteen stated hypotheses, and says none of them is proved outright there.
            </p>
          </>
        }
        underTheHood={
          <>
            <Callout kind="key-idea">
              <p>
                A proof checker trusts very little: a small kernel, the axioms of its logic, and the statement it was
                asked to check. If those are right, the proof is right, however long it is. What it can’t do is explain
                the proof, or say whether its ideas are new or simpler than they look. That takes people reading it,
                which has only begun. It’s the same idea as{" "}
                <Link href="/how-it-works#proving-huge-primes">this site’s certificates</Link>: checking a proof is far
                easier than finding one, so the checker can be small and trusted while the search is huge.
              </p>
            </Callout>
          </>
        }
        turtles={
          <>
            <p>
              The Lean archive is large: <KeyFigure>175,187 files</KeyFigure>, <KeyFigure>about 17 million lines</KeyFigure>. Terence Tao called it “an (enormous)
              Lean-only proof” and wrote that “the digestion process will take some time”.
            </p>
          </>
        }
      >
        <p>
          On 20 November 2026, Levent Alpöge, a mathematician at Anthropic, announced a proof of the Riemann
          hypothesis, found working with Claude, Anthropic’s AI system. He released it as a formal proof in Lean, a
          language in which a computer checks every step. On 21 November the Lean FRO and the Mathlib Initiative, who
          maintain Lean and its library of mathematics, certified “that both the statement and the proof of the
          Riemann Hypothesis are correct.” No complete human-readable proof has been published or refereed yet, so
          mathematicians don’t yet fully understand it.
        </p>
      </DepthSection>

      <DepthSection
        id="schoenfelds-bound"
        title={titleOf("schoenfelds-bound")}
        deeper={
          <>
            <p>
              The bound is generous. At 10¹² the gap is <KeyFigure>38,263</KeyFigure> and the bound about 1.1 million. At 10²⁹ the gap is
              about 4.6 trillion and the bound about 840 trillion. Schoenfeld’s statement starts at 2,657; below that
              it isn’t claimed. And the bound isn’t part of the Lean proof. The Lean archive proves the hypothesis
              itself. The step from the hypothesis to the bound is Schoenfeld’s 1976 paper, read and refereed by
              people, and as far as these sources say, not formalized in Lean.
            </p>
          </>
        }
        underTheHood={
          <>
            <p>
              As its title says, Schoenfeld’s paper is about two related counts, Chebyshev’s functions θ(<em>x</em>)
              and ψ(<em>x</em>), which weigh each prime by its logarithm; the bound for π(<em>x</em>) is one of its
              corollaries. Johnston’s idea is that the zeros up to a given height control the count up to a size set
              by that height. With every zero up to 3 × 10¹² known to lie on the line, the bound can be proven up to
              1.101 × 10²⁶ without assuming anything.
            </p>
          </>
        }
        turtles={
          <>
            <p>
              Johnston’s condition, exactly: the bound holds at <em>x</em> if every zero up to height <em>T</em> lies
              on the line, where <em>T</em> ≥ 9.06 · √(<em>x</em> / ln <em>x</em>) / ln ln <em>x</em>. With{" "}
              <em>T</em> = 3 × 10¹², that reaches 1.101 × 10²⁶. Before the proof, each further height checked by
              computer pushed the proven range a little further. The proof covers every <em>x</em> at once.
            </p>
          </>
        }
      >
        <p>
          In 1976 Lowell Schoenfeld proved that if the Riemann hypothesis is true, then for every <em>x</em> from
          2,657 up, |π(<em>x</em>) − li(<em>x</em>)| &lt; √<em>x</em> · ln <em>x</em> / (8π). Part of that range was
          settled without the hypothesis: Daniel Johnston showed that the bound holds for every <em>x</em> from 2,657
          to <KeyFigure>1.101 × 10²⁶</KeyFigure>, using Platt and Trudgian’s check of the zeros. What the 2026 proof adds is the rest. For
          every <em>x</em> beyond 1.101 × 10²⁶, the bound now follows from the computer-checked proof together with
          Schoenfeld’s paper.
        </p>
      </DepthSection>

      <DepthSection
        id="li-on-this-site"
        title={titleOf("li-on-this-site")}
        deeper={
          <>
            <p>
              Up to 1.101 × 10²⁶ that limit already held, from Johnston’s result. Beyond it, it now follows from the
              computer-checked proof. The list itself hasn’t changed: its labels still say “≈”. None of the site’s
              proofs depend on the hypothesis, either. ECPP certificates prove each prime on their own, and
              Miller–Rabin below 3.3 × 10²⁴ rests on a published computation.
            </p>
          </>
        }
        underTheHood={
          <>
            <Callout kind="careful">
              <p>
                The site computes li(<em>x</em>) with{" "}
                <Link href="/how-it-works#ramanujan-series">Ramanujan’s series</Link>, and past 10³⁰⁰ with an
                asymptotic expansion. Ordinary numbers keep about 16 significant digits. That’s far finer than the
                bound for most of the list, but not everywhere: measured against a 60-digit li, a label’s own error
                first goes past the bound near <KeyFigure>1.6 × 10³³</KeyFigure>, and from about 2.5 × 10³⁴ it’s past it at every size tried.
                There the bound says nothing more about the labels than their rounding already does.
              </p>
            </Callout>
          </>
        }
      >
        <p>
          After a jump, the list can’t count every prime below where it lands, so it labels positions with an
          estimate, “≈ #n”, from li(<em>x</em>) (<Link href="/how-it-works#estimated-positions">how it works</Link>
          ). Schoenfeld’s bound limits how far off such a label can be. Jumping to a trillion lands on
          1,000,000,000,039, labelled ≈ #37,607,950,282. The bound there is about 1.1 million, and the true position
          is <KeyFigure>about 38,000 lower</KeyFigure>.
        </p>
      </DepthSection>

      <DepthSection id="sources" title={titleOf("sources")}>
        <ul data-testid="sources">
          {SOURCES.map((source) => (
            <li key={source.href}>
              <a href={source.href}>{source.text}</a>
            </li>
          ))}
        </ul>
      </DepthSection>
      {/* before the first paint: the reader's depth (lib/readingDepth.ts) */}
      <ApplyDepthScript />
    </Article>
  );
}
