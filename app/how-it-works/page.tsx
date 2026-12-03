import Link from "next/link";
import { pageMetadata } from "@/lib/pageMetadata";
import { showcaseCertificate } from "@/lib/showcaseCertificate";
import { AUTHOR_NAME, AUTHOR_URL, SITE_URL } from "@/lib/site";
import { Article } from "../components/Article";
import { GPU_CALL_TIMEOUT_MS } from "@/lib/primes/remoteGpuStripper";
import { CertificateView } from "../components/CertificateView";
import { CodeBlock } from "../components/CodeBlock";
import { ApplyDepthScript } from "../components/ApplyDepthScript";
import { DepthSection } from "../components/DepthSection";
import { DepthSwitch } from "../components/DepthSwitch";
import { Callout } from "../components/Callout";
import { JsonLd } from "../components/JsonLd";
import { KeyFigure } from "../components/KeyFigure";
import { ScrollableTable } from "../components/ScrollableTable";
import { SegmentDemo } from "../components/SegmentDemo";
import { SieveDemo } from "../components/SieveDemo";

const PAGE_PATH = "/how-it-works";
const PAGE_TITLE = "How It Works: Sieves, Prime Counting and Big Numbers | Every Prime Number";
const PAGE_HEADLINE = "How Every Prime Number works";
const PAGE_DESCRIPTION =
  "How Every Prime Number finds primes live in your browser: the segmented sieve of Eratosthenes on several threads, a constant-memory infinite scroll, estimating π(x) with li(x), numbers bigger than 64 bits as 32-bit limbs, and proving huge primes with elliptic curve certificates, with help from the GPU.";

export const metadata = pageMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  path: PAGE_PATH,
});

const TECH_ARTICLE_DATA = {
  "@context": "https://schema.org",
  "@type": "TechArticle",
  headline: PAGE_HEADLINE,
  description: PAGE_DESCRIPTION,
  url: `${SITE_URL}${PAGE_PATH}`,
  author: { "@type": "Person", name: AUTHOR_NAME, url: AUTHOR_URL },
};

// Each section in layered depth (DepthSection.tsx). Sections merged into another
// keep their old id on an h3 there, so every link to them still lands.
const SECTIONS = [
  { id: "what-is-a-prime-number", title: "What is a prime number?" },
  { id: "sieve-of-eratosthenes", title: "How the sieve of Eratosthenes works" },
  { id: "segmented-sieve", title: "How the segmented sieve of Eratosthenes works" },
  { id: "constant-memory-infinite-scroll", title: "How an infinite scroll can use constant memory" },
  { id: "how-many-primes-below-x", title: "How many primes are there below x?" },
  { id: "javascript-number-limit", title: "What is the largest number JavaScript can store exactly?" },
  { id: "proving-huge-primes", title: "How to prove a huge number is prime: elliptic curve certificates" },
  { id: "independent-checks", title: "How the site checks its own answers" },
  { id: "gpu-proofs", title: "Can a GPU help prove a number is prime?" },
  { id: "displaying-long-primes", title: "How the list shows primes too long for the screen" },
  { id: "measuring-speed", title: "Why measuring speed in a browser is harder than it looks" },
] as const;

function titleOf(id: (typeof SECTIONS)[number]["id"]): string {
  return SECTIONS.find((candidate) => candidate.id === id)!.title;
}

export default function HowItWorksPage() {
  const showcase = showcaseCertificate();
  return (
    <Article
      title={PAGE_HEADLINE}
      lead="The math and engineering behind an infinite list of primes that your own computer calculates as you scroll."
    >
      <JsonLd data={TECH_ARTICLE_DATA} />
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
        id="what-is-a-prime-number"
        title={titleOf("what-is-a-prime-number")}
        deeper={
          <>
            <h3 id="why-check-up-to-square-root">Why you only need to check divisors up to √n</h3>
            <Callout kind="key-idea">
              <p>
                To test whether a number <em>n</em> is prime, you can try dividing it by smaller numbers.
                You only need to go up to its square root, √<em>n</em>. If <em>n</em> isn’t prime, it
                splits into two factors, and they can’t both be bigger than √<em>n</em>, so the smaller
                one is at most √<em>n</em>. To test 1,000,003, divisors up to 1,000 are enough. Only prime
                divisors need trying, since any other divisor is a product of smaller primes that would
                have been found first.
              </p>
            </Callout>
            <p>
              <Link href="/what-is-a-prime-number" className="link-card">For a gentler introduction, see What is a prime number? →</Link>
            </p>
          </>
        }
        underTheHood={
          <>
            <p>
              Here is the same argument in symbols. If <code>n</code> = <em>a</em> × <em>b</em> with <em>a</em> ≤ <em>b</em>:
            </p>
            <math display="block">
              <mi>n</mi>
              <mo>=</mo>
              <mi>a</mi>
              <mo>×</mo>
              <mi>b</mi>
              <mtext>&nbsp;with&nbsp;</mtext>
              <mi>a</mi>
              <mo>≤</mo>
              <mi>b</mi>
              <mspace width="1em" />
              <mo>⟹</mo>
              <mspace width="1em" />
              <msup>
                <mi>a</mi>
                <mn>2</mn>
              </msup>
              <mo>≤</mo>
              <mi>a</mi>
              <mi>b</mi>
              <mo>=</mo>
              <mi>n</mi>
              <mspace width="1em" />
              <mo>⟹</mo>
              <mspace width="1em" />
              <mi>a</mi>
              <mo>≤</mo>
              <msqrt>
                <mi>n</mi>
              </msqrt>
            </math>
            <p>
              So if nothing up to √n divides <code>n</code>, nothing above it does either: its
              partner would have turned up first. For 1,000,003 that means <KeyFigure>168 divisions</KeyFigure>, one by
              each prime up to 1,000, instead of a million.
            </p>
          </>
        }
        turtles={
          <>
            <p>
              Trial division is fine for small numbers, but not for the far end of the list.
              Near 10²⁶, just past where the site switches to proofs, √<em>n</em> is 10¹³, and
              there are about <KeyFigure>346 billion primes</KeyFigure> below that to try, for one number. At 300
              digits it would be about <KeyFigure>3 × 10¹⁴⁷ divisions</KeyFigure>. That’s why the list uses a sieve up
              close and proofs far out, and never divides its way to an answer.
            </p>
          </>
        }
      >
        <p>
          A prime number is a whole number greater than 1 whose only divisors are 1 and itself. 7 is
          prime: no other whole number divides it evenly. 12 is not, because 12 = 3 × 4. Every whole
          number above 1 is either prime or a product of primes, and there are infinitely many primes.
        </p>
      </DepthSection>

      <DepthSection
        id="sieve-of-eratosthenes"
        title={titleOf("sieve-of-eratosthenes")}
        deeper={
          <>
            <p>
              Two details make the sieve fast. Crossing out for a prime <em>p</em> can start at
              <em>p</em>², because every smaller multiple of <em>p</em> has a smaller prime factor and
              is already crossed out. And the work can stop once <em>p</em>² is past the limit: whatever
              is left by then is prime. The sieve never divides anything. It only steps through the list
              in jumps of <em>p</em>.
            </p>
            <Callout kind="careful">
              <p>
                The catch is memory: the sieve needs a place for every number up to the limit. Sieving up
                to a trillion that way would need <KeyFigure>a trillion places</KeyFigure>.
              </p>
            </Callout>
          </>
        }
        underTheHood={
          <>
            <p>
              The site’s sieve leaves out even numbers entirely. 2 is handled on its own, and
              every other even number is composite. That halves both the memory and the work.
              Each odd number gets one byte, so a window of 65,536 numbers fits in <KeyFigure>32 KB</KeyFigure>. The
              first base primes come from a plain sieve of everything below 65,536. Those <KeyFigure>6,542</KeyFigure>{" "}
              primes are enough to sieve every number up to 2³² completely.
            </p>
          </>
        }
      >
        <p>
          The sieve of Eratosthenes finds every prime up to a limit without testing numbers one at a
          time. List the numbers from 2 to the limit. The first number, 2, is prime, so cross out all
          its multiples. The next number not crossed out is the next prime: cross out its multiples
          too, and repeat. The numbers left at the end are the primes. The method is more than two
          thousand years old.
        </p>
        <p>Try it: step through the sieve up to 120.</p>
        <SieveDemo />
      </DepthSection>

      <DepthSection
        id="segmented-sieve"
        title={titleOf("segmented-sieve")}
        deeper={
          <>
            <p>
              Each segment needs its base primes: every prime up to the square root of the segment’s
              largest number, since those are the only ones that can divide anything in it. They are
              few: the primes below 1,000,000 cover every number up to a trillion. For each base prime,
              the sieve jumps straight to its first multiple inside the segment and crosses out every
              multiple from there. Whatever survives is prime.
            </p>
            <Callout kind="example">
              <p>A small worked example: the primes from 100 to 119.</p>
              <ul>
                <li>√119 is just under 11, so the base primes are 2, 3, 5 and 7.</li>
                <li>2 crosses off 100, 102, 104, …, 118.</li>
                <li>3 starts at 102 (the first multiple of 3 from 100) and crosses off 102, 105, 108, 111, 114, 117.</li>
                <li>5 crosses off 100, 105, 110, 115.</li>
                <li>7 starts at 105 and crosses off 105, 112, 119.</li>
                <li>
                  The survivors are <strong>101, 103, 107, 109 and 113</strong>, the five primes in
                  that range.
                </li>
              </ul>
            </Callout>
            <p>
              On the site, a segment covers 65,536 numbers, and the list asks for primes in batches of
              500. Primes thin out as numbers grow, so a batch covers a wider stretch further out, and
              each segment has more base primes to cross out with. Sieving on 9 threads of a recent
              laptop, a batch near a million takes about 0.1 ms, near a trillion 0.3 ms, near 2⁵³ about
              1.5 ms, near 2⁶³ about 2 ms, and near 10²⁴ about 6 ms.
            </p>
          </>
        }
        underTheHood={
          <>
            <p>In code, one segment looks roughly like this:</p>
            <CodeBlock
              language="javascript"
              code={`// The primes in [low, high), given every prime up to √high.
function sieveSegment(low, high, basePrimes, isComposite) {
  isComposite.fill(0, 0, high - low); // reuse one buffer for every segment
  for (const prime of basePrimes) {
    if (prime * prime >= high) break;
    // First multiple of prime inside the segment, but never below prime².
    const firstMultiple = Math.max(prime * prime, Math.ceil(low / prime) * prime);
    for (let multiple = firstMultiple; multiple < high; multiple += prime) {
      isComposite[multiple - low] = 1;
    }
  }
  const primes = [];
  for (let candidate = Math.max(low, 2); candidate < high; candidate++) {
    if (!isComposite[candidate - low]) primes.push(candidate);
  }
  return primes;
}`}
            />
            <p>
              The site’s version is written in C, compiled to WebAssembly, and runs in a
              background worker. Memory stays flat because the scratch buffer is the same size
              for every segment, wherever it is on the number line. Only the list of base primes
              grows, with the square root of the numbers. Everything up to 2⁶⁴ needs every prime
              below 2³², <KeyFigure>about 203 million</KeyFigure> of them. To fit, they’re stored as the gaps between
              them, halved (every gap after 2 is even), one byte each. The worker adds base
              primes only when the numbers need them, up to a point it measures on your device.
            </p>
            <p>
              On a device with several cores, the sieve uses one thread fewer than there are
              cores, so the page keeps one for scrolling. A batch of 500 primes nearly always
              fits in one segment, so the threads share it. Each crosses out with its own slice
              of the base primes, and their marks are combined at the end. Splitting only pays
              once a segment has many base primes, so the worker measures where that starts on
              your device. Building the base primes is split the other way: each thread sieves a
              whole segment of its own. When the sieve uses Miller–Rabin (next level down), the
              threads share those tests too. Threads need shared memory, which browsers allow
              only on cross-origin isolated pages. Where threads can’t start, the worker uses
              one. The primes are the same either way, just slower, and the “threads” line under
              the counter shows which you have.
            </p>
          </>
        }
        turtles={
          <>
            <p>
              To sieve near <em>x</em> completely, the worker needs every prime up to
              √<em>x</em>. That gets slower, and takes more memory, as <em>x</em> grows. So past
              a point it stops. It sieves with only a small set of base primes, which still
              crosses off most composites, and tests each number that survives with
              Miller–Rabin: the same deterministic test the site uses to check every prime
              before it’s shown (see <a href="#independent-checks">how the site checks its own
              answers</a>), written again in C. A test costs about the same however many base
              primes the sieve used, so this soon wins by a long way. Near 2⁶³ on a laptop, a
              batch takes <KeyFigure>about 2 ms instead of 39 ms</KeyFigure>, with 4 MB of base primes instead of 150
              MB.
            </p>
            <p>
              Where that point is depends on your device, so the worker measures it. The first
              time you go past 2³², it times real batches both ways at 2³⁶, 2⁴⁰, 2⁴⁴ and so on,
              and stops where the partial sieve is clearly faster. Then it tries a few sizes for
              the small set of base primes and keeps the fastest. Past 2⁶⁴, where the arithmetic
              changes, it times those sizes again. Both ways must find exactly the same primes,
              or the site stops with an error, so every measurement is also a check.
              Miller–Rabin with these bases is only a proof below
              3,317,044,064,679,887,385,961,981 (about 3.3 × 10²⁴). Past it, each number the
              sieve can’t cross off needs a real proof, which has <a href="#proving-huge-primes">its
              own section below</a>.
            </p>
            <p>
              How much memory the base primes may use comes from your device, not from the code:{" "}
              <KeyFigure>a quarter of its memory</KeyFigure>, where the browser reports it. Browsers report at most 8
              GB, so that’s at most 2 GB. Staying within it is better than the browser closing
              the tab. Where the browser doesn’t say, the worker keeps growing until an
              allocation fails, at most to the 4 GB a WebAssembly module can address, and then
              puts its base primes back exactly as they were.
            </p>
            <p>
              The threads’ shared memory has to be reserved in full up front, so it’s sized from
              the same budget. Some browsers won’t reserve much (iOS Safari refuses 4 GB), so
              where one says no, the worker asks for half, then half again. Before a jump, it
              works out the least memory the base primes could possibly need. If even that won’t
              fit, it skips building them and sieves partially straight away.
            </p>
          </>
        }
      >
        <p>
          A sieve needs a place in memory for every number it checks, so it can’t take on an endless
          list in one go. The segmented sieve works on one fixed-size stretch of numbers at a time,
          called a segment. When a segment is done, the same memory is reused for the next one. That
          lets the site sieve much further than it could ever hold in memory at once.
        </p>
        <p>Try it: slide a 20-number window along, starting at 100.</p>
        <SegmentDemo />
      </DepthSection>

      <DepthSection
        id="constant-memory-infinite-scroll"
        title={titleOf("constant-memory-infinite-scroll")}
        deeper={
          <>
            <p>
              The 1,500 primes are three batches of 500. Scroll down until the bottom of the screen is{" "}
              <KeyFigure>60%</KeyFigure> of the way through the last batch, and the worker is asked for the next 500. They’re
              added at the end, and the first batch is dropped. Scrolling up works the same way in
              reverse, and stops at 2. When rows are added or dropped above you, the list moves its
              scroll position by exactly the same amount, so the primes on screen don’t jump.
            </p>
            <Callout kind="key-idea">
              <p>
                Three batches, not two, keep the screen in the middle batch after every change, far from
                both points where a new batch is fetched. With two, scrolling back and forth near an edge
                would keep fetching and dropping the same batches. Only the rows near the screen are
                actually drawn, so the page stays light however long the list is.
              </p>
            </Callout>
          </>
        }
        underTheHood={
          <>
            <p>
              Scrolling back up finds the primes again instead of keeping them. Keeping every
              prime would make memory grow forever. Finding them again keeps memory flat and
              only costs processor time, which is the point of the site anyway. The exception is
              past 3.3 × 10²⁴, where each prime needs a <a href="#proving-huge-primes">proof</a> that
              can take minutes. There the worker keeps the primes it has proven, up to <KeyFigure>16 MB</KeyFigure> of
              them, dropping the oldest first, so scrolling back doesn’t prove them all again.
            </p>
            <p>
              The worker only works when the list asks for more, so it never runs ahead into
              numbers nobody has scrolled to. While it works, it runs flat out on its background
              threads, leaving one core free, so the page stays responsive.
            </p>
          </>
        }
        turtles={
          <>
            <p>
              Memory for the base primes is reserved in one go before sieving starts, instead of
              grown a step at a time. The amount comes from li(<em>x</em>), which is just above
              the number of primes below <em>x</em> at every size the sieve reaches. So the
              worker reserves that many bytes, plus 1% and 64 KB for the rare gap too big for
              one byte. If that’s ever short, the C code grows the storage itself.
            </p>
            <p>
              WebAssembly memory never shrinks. After a jump near 2⁶³, the worker holds about
              150 MB of base primes. So when a jump needs less than a quarter of what the worker
              holds, and it holds at least 128 MB, the site starts a fresh worker. It builds
              only what the new place needs, and the browser gets the rest back.
            </p>
            <p>
              Past 3.3 × 10²⁴, a batch of 500 doesn’t arrive all at once. Each prime is shown as
              soon as it and every prime before it are proven, and the batch grows in place.
            </p>
          </>
        }
      >
        <p>
          The list never ends, but the page holds <KeyFigure>at most 1,500 primes</KeyFigure> at a time: the 500 around the
          screen and about 500 on each side. As you scroll forward, it computes the next primes and
          drops the oldest. Scrolling back usually means computing earlier primes again rather than
          storing them. Either way, the memory it uses stays the same however far you go.
        </p>
      </DepthSection>

      <DepthSection
        id="how-many-primes-below-x"
        title={titleOf("how-many-primes-below-x")}
        deeper={
          <>
            <p>
              Mathematicians write π(<em>x</em>) for the number of primes up to <em>x</em>. It has
              nothing to do with 3.14159…. π(10) = 4, counting 2, 3, 5 and 7. There’s no simple formula
              for π(<em>x</em>), but the logarithmic integral comes very close:
            </p>
            <math display="block">
              <mrow>
                <mi>π</mi>
                <mo>(</mo>
                <mi>x</mi>
                <mo>)</mo>
              </mrow>
              <mo>≈</mo>
              <mrow>
                <mi>li</mi>
                <mo>(</mo>
                <mi>x</mi>
                <mo>)</mo>
              </mrow>
              <mo>=</mo>
              <msubsup>
                <mo>∫</mo>
                <mn>0</mn>
                <mi>x</mi>
              </msubsup>
              <mfrac>
                <mrow>
                  <mi>d</mi>
                  <mi>t</mi>
                </mrow>
                <mrow>
                  <mi>ln</mi>
                  <mspace width="0.17em" />
                  <mi>t</mi>
                </mrow>
              </mfrac>
            </math>
            <p>
              It adds up the chance of each number being prime, about 1 in ln <em>t</em> near a number
              <em>t</em>. At a trillion:
            </p>
            <ScrollableTable label="Counting primes up to 10¹²">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Up to 10¹²</th>
                    <th scope="col">Value</th>
                    <th scope="col">Off by</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>π(10¹²), the real count</td>
                    <td>37,607,912,018</td>
                    <td>—</td>
                  </tr>
                  <tr>
                    <td>li(10¹²)</td>
                    <td>37,607,950,280.8</td>
                    <td>38,263 (0.0001%)</td>
                  </tr>
                  <tr>
                    <td>10¹² / ln 10¹²</td>
                    <td>36,191,206,825</td>
                    <td>1,416,705,193 (3.8%)</td>
                  </tr>
                </tbody>
              </table>
            </ScrollableTable>
            <p>
              The simpler <em>x</em> / ln <em>x</em>, often quoted, is <KeyFigure>about 37,000 times</KeyFigure> further off
              here.
            </p>
            <p>
              <Link href="/?jump=1000000000000" className="link-card">See it live: jump to a trillion →</Link>
            </p>
            <h3 id="estimated-positions">How the site estimates a prime’s position after a jump</h3>
            <Callout kind="example">
              <p>
                After a jump to, say, a trillion, the site doesn’t know how many primes it skipped:
                counting them would mean finding all 37.6 billion. So it estimates once. The first prime
                the jump finds gets li of that prime, rounded, and every other row counts exactly up or
                down from it. Jumping to a trillion lands on 1,000,000,000,039, labelled ≈
                #37,607,950,282: about 38,000 too high, or <KeyFigure>roughly 0.0001%</KeyFigure>. Scroll all the way back to 2,
                and every label becomes exact again.
              </p>
            </Callout>
            <p>
              <Link href="/?jump=1000000000" className="link-card">Try it: jump to a billion and look for the “≈” →</Link>
            </p>
            <p>
              <Link href="/riemann-hypothesis" className="link-card">How far can li(x) be off? See the Riemann hypothesis and the primes →</Link>
            </p>
          </>
        }
        underTheHood={
          <>
            <h3 id="ramanujan-series">Computing li(x) with Ramanujan’s series</h3>
            <p>
              There’s no button for li(<em>x</em>) on a calculator, and the integral can’t be
              worked out exactly. The site uses a series found by Srinivasa Ramanujan, which
              converges quickly for every <code>x</code> it needs:
            </p>
            <math display="block">
              <mrow>
                <mi>li</mi>
                <mo>(</mo>
                <mi>x</mi>
                <mo>)</mo>
              </mrow>
              <mo>=</mo>
              <mi>γ</mi>
              <mo>+</mo>
              <mi>ln</mi>
                  <mspace width="0.17em" />
              <mi>ln</mi>
                  <mspace width="0.17em" />
              <mi>x</mi>
              <mo>+</mo>
              <msqrt>
                <mi>x</mi>
              </msqrt>
              <munderover>
                <mo>∑</mo>
                <mrow>
                  <mi>n</mi>
                  <mo>=</mo>
                  <mn>1</mn>
                </mrow>
                <mi>∞</mi>
              </munderover>
              <mfrac>
                <mrow>
                  <msup>
                    <mrow>
                      <mo>(</mo>
                      <mo>−</mo>
                      <mn>1</mn>
                      <mo>)</mo>
                    </mrow>
                    <mrow>
                      <mi>n</mi>
                      <mo>−</mo>
                      <mn>1</mn>
                    </mrow>
                  </msup>
                  <msup>
                    <mrow>
                      <mo>(</mo>
                      <mi>ln</mi>
                  <mspace width="0.17em" />
                      <mi>x</mi>
                      <mo>)</mo>
                    </mrow>
                    <mi>n</mi>
                  </msup>
                </mrow>
                <mrow>
                  <mi>n</mi>
                  <mo>!</mo>
                  <mo>·</mo>
                  <msup>
                    <mn>2</mn>
                    <mrow>
                      <mi>n</mi>
                      <mo>−</mo>
                      <mn>1</mn>
                    </mrow>
                  </msup>
                </mrow>
              </mfrac>
              <munderover>
                <mo>∑</mo>
                <mrow>
                  <mi>k</mi>
                  <mo>=</mo>
                  <mn>0</mn>
                </mrow>
                <mrow>
                  <mo>⌊</mo>
                  <mo>(</mo>
                  <mi>n</mi>
                  <mo>−</mo>
                  <mn>1</mn>
                  <mo>)</mo>
                  <mo>/</mo>
                  <mn>2</mn>
                  <mo>⌋</mo>
                </mrow>
              </munderover>
              <mfrac>
                <mn>1</mn>
                <mrow>
                  <mn>2</mn>
                  <mi>k</mi>
                  <mo>+</mo>
                  <mn>1</mn>
                </mrow>
              </mfrac>
            </math>
            <p>
              Here γ ≈ 0.5772 is the Euler–Mascheroni constant. It looks fearsome, but in code
              it’s one loop. Each term is built from the one before, so there are no giant
              powers or factorials, and the loop stops as soon as a term is too small to change
              the total:
            </p>
            <CodeBlock
              language="javascript"
              code={`const lnX = Math.log(x);
let sum = 0;
let powerOverFactorial = 1; // (ln x)^n / (n! · 2^(n−1))
let oddReciprocalSum = 0;   // 1 + 1/3 + 1/5 + …

for (let n = 1; n <= 2000; n++) {
  powerOverFactorial *= n === 1 ? lnX : lnX / (2 * n);
  if (n % 2 === 1) oddReciprocalSum += 1 / n;
  const term = (n % 2 === 1 ? 1 : -1) * powerOverFactorial * oddReciprocalSum;
  sum += term;
  if (n > lnX && Math.abs(term) < Number.EPSILON * Math.abs(sum)) break;
}
return EULER_MASCHERONI + Math.log(lnX) + Math.sqrt(x) * sum;`}
            />
          </>
        }
        turtles={
          <>
            <p>
              The site’s tests check it against known values: li(10⁶) ≈ 78,627.5, li(10⁹) ≈
              50,849,234.9 and li(10¹²) ≈ 37,607,950,280.8, all to within 0.1.
            </p>
            <p>
              Past 10³⁰⁰, li(<em>x</em>) is too big for an ordinary JavaScript number, which stops
              near 1.8 × 10³⁰⁸. So there the site uses the asymptotic expansion{" "}
              <math>
                <mrow>
                  <mi>li</mi>
                  <mo>(</mo>
                  <mi>x</mi>
                  <mo>)</mo>
                </mrow>
                <mo>≈</mo>
                <mfrac>
                  <mi>x</mi>
                  <mrow>
                    <mi>ln</mi>
                    <mspace width="0.17em" />
                    <mi>x</mi>
                  </mrow>
                </mfrac>
                <munderover>
                  <mo>∑</mo>
                  <mrow>
                    <mi>k</mi>
                    <mo>=</mo>
                    <mn>0</mn>
                  </mrow>
                  <mi>K</mi>
                </munderover>
                <mfrac>
                  <mrow>
                    <mi>k</mi>
                    <mo>!</mo>
                  </mrow>
                  <msup>
                    <mrow>
                      <mo>(</mo>
                      <mi>ln</mi>
                      <mspace width="0.17em" />
                      <mi>x</mi>
                      <mo>)</mo>
                    </mrow>
                    <mi>k</mi>
                  </msup>
                </mfrac>
              </math>
              , stopping at the <em>K</em> where its terms are smallest, and does the last multiplication by{" "}
              <em>x</em> in <code>BigInt</code>.
            </p>
          </>
        }
      >
        <p>
          Primes get rarer as numbers grow. Below 100, one number in four is prime. Near a trillion,{" "}
          <KeyFigure>about one in 28</KeyFigure> is. A formula called the logarithmic integral, li(<em>x</em>), estimates how many
          primes there are up to any number <em>x</em>, and it is very accurate. The site relies on it after
          a jump: it can’t count every prime it skipped, so positions there are estimates, marked with
          “≈”.
        </p>
      </DepthSection>

      <DepthSection
        id="javascript-number-limit"
        title={titleOf("javascript-number-limit")}
        deeper={
          <>
            <Callout kind="careful">
              <p>
                Past 9,007,199,254,740,991, JavaScript numbers round: <code>2**53 + 1</code> comes out as
                9,007,199,254,740,992. A prime finder that rounded would show wrong primes, so the page
                never uses ordinary numbers for primes. Every prime goes from the C code to the screen as
                a <code>BigInt</code>, which in Chrome can hold <KeyFigure>about 323 million digits</KeyFigure>.
              </p>
            </Callout>
            <h3 id="numbers-bigger-than-64-bits">How to work with numbers bigger than 64 bits: 32-bit limbs</h3>
            <p>
              Below 2⁶⁴, about 18 quintillion, the C code uses plain 64-bit whole numbers, the fast
              path. From 2⁶⁴ on, a number is an array of 32-bit limbs, least significant first, plus a
              count of how many there are:
            </p>
            <math display="block">
              <mi>x</mi>
              <mo>=</mo>
              <msub>
                <mi>ℓ</mi>
                <mn>0</mn>
              </msub>
              <mo>+</mo>
              <msub>
                <mi>ℓ</mi>
                <mn>1</mn>
              </msub>
              <mo>·</mo>
              <msup>
                <mn>2</mn>
                <mn>32</mn>
              </msup>
              <mo>+</mo>
              <msub>
                <mi>ℓ</mi>
                <mn>2</mn>
              </msub>
              <mo>·</mo>
              <msup>
                <mn>2</mn>
                <mn>64</mn>
              </msup>
              <mo>+</mo>
              <mo>⋯</mo>
            </math>
            <Callout kind="example">
              <p>
                The first prime past 2⁶⁴, 18,446,744,073,709,551,629, is three limbs, 13, 0 and 1, because
                it equals 13 + 0 · 2³² + 1 · 2⁶⁴.
              </p>
            </Callout>
          </>
        }
        underTheHood={
          <>
            <p>
              There’s no fixed maximum: a number gets as many limbs as it needs. The sieve needs
              only a few operations on them: compare, add or subtract a small number (to step
              from one window to the next), a square root that may round up but never down (to
              know which base primes a window needs), and the one that does the real work, <strong>big
              mod small</strong>. Below 2⁶⁴ the site’s own test suite runs the limb code too,
              and it has to find exactly the same primes as the fast path.
            </p>
            <h3 id="big-mod-small">Where a base prime lands: big mod small</h3>
            <p>
              To cross off the multiples of a base prime <em>p</em> in a window starting at <code>low</code>,
              the sieve needs the first multiple of <em>p</em> at or after <code>low</code>.
              That comes from the remainder <code>low mod p</code>, worked out by long division
              one limb at a time, most significant first. It’s the way you’d divide by hand, a
              digit at a time, except that each digit is 32 bits:
            </p>
            <math display="block">
              <mi>r</mi>
              <mo>←</mo>
              <mrow>
                <mo>(</mo>
                <mi>r</mi>
                <mo>·</mo>
                <msup>
                  <mn>2</mn>
                  <mn>32</mn>
                </msup>
                <mo>+</mo>
                <msub>
                  <mi>ℓ</mi>
                  <mi>i</mi>
                </msub>
                <mo>)</mo>
              </mrow>
              <mspace width="0.3em" />
              <mi>mod</mi>
              <mspace width="0.3em" />
              <mi>p</mi>
            </math>
            <CodeBlock
              language="c"
              code={`// low mod p: one 32-bit limb at a time, most significant first
uint64_t remainder = 0;
for (size_t index = limb_count; index-- > 0;)
  remainder = ((remainder << 32) | limbs[index]) % p;`}
            />
            <p>
              The first multiple is then <em>p</em> − <em>r</em> past <code>low</code>, or <code>low</code> itself
              if <em>r</em> is 0. Segments hold only odd numbers, so if that lands on an even
              number, it moves on by one more <em>p</em>.
            </p>

            <h3 id="small-inner-loop">Why the inner loop never touches a big number</h3>
            <p>
              Everything after that is small. A window covers 65,536 numbers, so every position
              in it is below 65,536, and the marking loop is the fast path’s own: start at the
              first position and step by <em>p</em>. The big-number work happens once per base
              prime per window, never once per multiple. Primes leave the sieve the same way:
              the window’s first prime as limbs, and every other prime as a small offset from
              it. JavaScript rebuilds each one as a <code>BigInt</code>, most significant limb
              first, with <code>(result &lt;&lt; 32n) | limb</code>, so no
              prime ever passes through an ordinary JavaScript number.
            </p>
          </>
        }
        turtles={
          <>
            <h3 id="64-bit-remainder">Why the remainder uses 64-bit arithmetic in WebAssembly</h3>
            <p>
              The remainder <em>r</em> is always less than <em>p</em>. While <em>p</em> is below 2³²,{" "}
              <em>r</em> · 2³² + a limb is below 2⁶⁴, so each step is one 64-bit division, a single
              WebAssembly instruction. A base prime of 2³² or more would need a 128-bit intermediate,
              and WebAssembly has no 128-bit division at all: the compiler turns it into a call to a
              software routine. Every base prime stays below 2³² until about 2⁶⁴ + 1.3 × 10¹¹ (that’s
              where (2³² + 15)², the next prime’s square, falls), so the sieve uses the 64-bit version
              whenever it can and keeps the 128-bit one for the rest. Near 2⁶⁴, that alone made a
              batch on one thread <KeyFigure>about five times faster</KeyFigure>: from 2.6 seconds to under half a second.
            </p>
            <p>
              Even BigInt has a ceiling, set by the browser. In Chrome a BigInt can have at most
              2³⁰ bits, which is 323,228,496 digits. A jump or a check past that gets a message
              saying so instead of a crash. Chrome throws a SyntaxError there, not the
              RangeError you might expect, so the site catches any error. A number written as a
              power is refused before it’s built: <code>10^400000000</code> is turned away at
              once, with its digit count.
            </p>
            <p>
              GPU shaders only have 32-bit integers, which is one reason the limbs are 32 bits: the
              GPU works on the very same limbs (see{" "}
              <a href="#gpu-proofs">can a GPU help prove a number is prime?</a>).
            </p>
          </>
        }
      >
        <p>
          JavaScript, the language this page runs in, stores ordinary numbers exactly only up to{" "}
          <KeyFigure>9,007,199,254,740,991</KeyFigure>, about 9 quadrillion. Past that, it starts rounding, and a list of
          primes can’t allow that. So the page keeps every prime as a <code>BigInt</code>, a type of JavaScript
          number that stays exact at any size the browser can hold. The C code that finds the primes
          builds its large numbers out of 32-bit pieces, called limbs, using as many as each number
          needs.
        </p>
      </DepthSection>

      <DepthSection
        id="proving-huge-primes"
        title={titleOf("proving-huge-primes")}
        deeper={
          <>
            <p>
              Miller–Rabin checks, for a few chosen bases, a property that every prime has. With the
              first 13 primes as bases, a published computation shows it never calls a composite prime
              below <KeyFigure>3,317,044,064,679,887,385,961,981</KeyFigure>. That number is itself composite and passes all
              13, which is why the line is there.
            </p>
            <Callout kind="careful">
              <p>
                Past it, each number the sieve can’t rule out goes through two stages. First, a fast
                filter: the Baillie–PSW test (BPSW). Most composites fail it at once, and a fail is a
                proof. A pass only makes a number a probable prime: no composite is known to pass, but
                nobody has proven that none does. Then the proof itself, with ECPP, which produces the
                certificate.
              </p>
            </Callout>
            <p>
              On a laptop, on one thread, a proof takes about <KeyFigure>0.06 seconds</KeyFigure> at 100 digits, <KeyFigure>0.8 seconds</KeyFigure> at
              200 and <KeyFigure>6 seconds</KeyFigure> at 300. While a prime is being proven, the row at that end of the list
              says “proving primality…”, with how long it has taken so far.
            </p>
            <p>
              <Link href="/random-prime" className="link-card">Want to see one? Get a random prime, with its certificate →</Link>
            </p>
            <p>
              <Link href="/is-prime" className="link-card">Or check a number of your own: is it prime? →</Link>
            </p>
          </>
        }
        underTheHood={
          <>
            <p>
              The proof uses <strong>elliptic curve primality proving</strong> (ECPP, after
              Atkin and Morain). Take a curve <em>y</em>² = <em>x</em>³ + <em>ax</em> + <em>b</em>,
              working modulo <em>N</em>, and a point <em>Q</em> on it. Suppose that adding <em>Q</em> to
              itself <em>q</em> times gives the curve’s identity point, for a prime <em>q</em> with
            </p>
            <math display="block">
              <mi>q</mi>
              <mo>&gt;</mo>
              <msup>
                <mrow>
                  <mo>(</mo>
                  <msup>
                    <mi>N</mi>
                    <mrow>
                      <mn>1</mn>
                      <mo>/</mo>
                      <mn>4</mn>
                    </mrow>
                  </msup>
                  <mo>+</mo>
                  <mn>1</mn>
                  <mo>)</mo>
                </mrow>
                <mn>2</mn>
              </msup>
            </math>
            <p>
              Then <em>N</em> is prime. Here’s why. Take any prime factor <em>p</em> of <em>N</em>.
              Working modulo <em>p</em>, the point still has order <em>q</em>, so the curve
              modulo <em>p</em> has at least <em>q</em> points. Hasse’s theorem says it has at
              most (√<em>p</em> + 1)², so
            </p>
            <math display="block">
              <msup>
                <mrow>
                  <mo>(</mo>
                  <msqrt>
                    <mi>p</mi>
                  </msqrt>
                  <mo>+</mo>
                  <mn>1</mn>
                  <mo>)</mo>
                </mrow>
                <mn>2</mn>
              </msup>
              <mo>≥</mo>
              <mi>q</mi>
              <mo>&gt;</mo>
              <msup>
                <mrow>
                  <mo>(</mo>
                  <msup>
                    <mi>N</mi>
                    <mrow>
                      <mn>1</mn>
                      <mo>/</mo>
                      <mn>4</mn>
                    </mrow>
                  </msup>
                  <mo>+</mo>
                  <mn>1</mn>
                  <mo>)</mo>
                </mrow>
                <mn>2</mn>
              </msup>
              <mspace width="1em" />
              <mo>⟹</mo>
              <mspace width="1em" />
              <mi>p</mi>
              <mo>&gt;</mo>
              <msqrt>
                <mi>N</mi>
              </msqrt>
            </math>
            <Callout kind="key-idea">
              <p>
                Every prime factor of <em>N</em> is bigger than √<em>N</em>, and only a prime can
                have that. So proving <em>N</em> comes down to proving <em>q</em>, a smaller
                number. The prover repeats the step on <em>q</em>, and again, until the number is
                below 3.3 × 10²⁴, where Miller–Rabin finishes the job. The curves, points and <em>q</em>s
                together are the <strong>certificate</strong>: anyone can check it without redoing
                the search.
              </p>
            </Callout>
            <p>
              The hard part is finding a curve whose number of points has a large prime factor.
              ECPP builds one from a discriminant <em>D</em>, a negative number with 4<em>N</em> = <em>t</em>²
              + |<em>D</em>|<em>v</em>², using a root of a Hilbert class polynomial modulo <em>N</em>.
              The site computes those polynomials as it needs them, cheapest first, instead of
              keeping a table, so no table can run out. If a chain gets stuck, the prover backs
              up and tries another way down. A composite that slipped past BPSW never gets a
              certificate: it would stay pending, and the list would wait there rather than show
              it.
            </p>
            <Callout kind="example">
              <p>
                Here is a real one: the certificate this site’s prover found for 2⁶⁰⁷ − 1, a 183-digit
                Mersenne prime, checked by the site’s own checker when this page was built. Mersenne
                primes have a faster test of their own, but ECPP works on any prime, so it makes a good
                example.
              </p>
            </Callout>
            <CertificateView prime={showcase.prime} steps={showcase.steps} />
            <p>
              Each thread proves a different prime at once. A prime appears as soon as it and
              every prime before it are proven and checked. Meanwhile the “proving primality…”
              row also shows how far down its chain the proof has got. Stop pauses a proof
              instead of throwing it away: scroll on or jump back, and it carries on where it
              was. Once primes take a minute or more each, the button says “Give up” instead. It
              does the same thing.
            </p>
          </>
        }
        turtles={
          <>
            <p>
              <strong>BPSW</strong> is two tests. The first is a strong probable-prime test to
              base 2: one round of Miller–Rabin. The second is a strong Lucas test, which uses a
              different kind of sequence. Its parameter <em>D</em> is chosen by Selfridge’s
              method: the first of 5, −7, 9, −11, … for which (<em>D</em> / <em>n</em>) = −1.
              The two tests fail in different ways. No number is known to fool both, but nobody
              has proven that none does. So a pass only makes a number “probably prime”, and the
              site never stops there.
            </p>
            <p>
              To use a discriminant <em>D</em>, the prover needs whole numbers <em>t</em> and <em>v</em> with
              4<em>N</em> = <em>t</em>² + |<em>D</em>|<em>v</em>². <strong>Cornacchia’s
              algorithm</strong> finds them from a square root of <em>D</em> modulo <em>N</em>,
              in about as many steps as Euclid’s algorithm. The curve then has <em>N</em> + 1 − <em>t</em> or <em>N</em> +
              1 + <em>t</em> points (<em>D</em> = −3 and −4 allow a few more). Those are the
              orders that get stripped.
            </p>
            <p>
              Most discriminants are no use for a given <em>N</em>, and many can be ruled out
              cheaply. <em>D</em> splits into prime discriminants: −4, 8 and −8, and ±<em>p</em> for
              each odd prime <em>p</em> in it, with the sign that makes it one more than a
              multiple of 4. If <em>N</em> is prime and <em>D</em> can work, every one of those
              must be a square modulo <em>N</em>. So the prover checks each one once per <em>N</em>,
              with a quick Jacobi symbol, and skips any <em>D</em> that contains a non-square.
              For the rest, the square root of <em>D</em> is the product of its pieces’ roots,
              which are worked out once per <em>N</em> and kept. That more than halved proof
              times at 200 and 300 digits.
            </p>
            <p>
              Each of those roots comes from the <strong>Tonelli–Shanks</strong> method. Write <em>N</em> −
              1 as 2<sup><em>e</em></sup> × <em>m</em> with <em>m</em> odd. The method needs a
              constant <em>c</em>, a power of a number that isn’t a square, and <em>c</em> is
              the same for every root modulo the same <em>N</em>. It used to be worked out again
              for each root, along with two more powers: three modular exponentiations per root.
              Now <em>c</em> is worked out once per <em>N</em> and kept, and each root of <em>a</em> costs
              one exponentiation, <em>w</em> = <em>a</em><sup>(<em>m</em> − 1)/2</sup>. Then <em>r</em> = <em>w</em>·<em>a</em> and <em>t</em> = <em>w</em>·<em>r</em> are
              plain multiplications, and the method’s short loop finishes the job. <em>N</em> is
              only probably prime at that point, so every root is squared to check it. Roots got
              about 3 times faster (at 300 digits, from about 2.0 ms to 0.66 ms each, on one
              thread), and whole proofs 1.2 to 2.1 times faster, the most at 500 digits. Every
              certificate came out exactly as before.
            </p>
            <p>
              Class polynomials are computed with fixed-point complex numbers. If a coefficient
              doesn’t come out close enough to a whole number, the precision doubles and it
              tries again. A wrong polynomial couldn’t produce a wrong proof: it would only give
              a curve that fails its point check.
            </p>
            <p>
              Each step looks at discriminants in order, keeps the four best options it finds,
              and goes down into the one with the smallest <em>q</em>. If a step has looked at
              2,048 discriminants without finishing, it hands back to the step above, which
              tries its next option. If even the first step gets stuck, the limit doubles and
              the search goes on. There’s no point where it gives up and calls the number
              composite: an unproven number just stays pending.
            </p>
          </>
        }
      >
        <p>
          Below about <KeyFigure>3.3 × 10²⁴</KeyFigure>, a 25-digit number, a fast test called Miller–Rabin is known to give
          the right answer every time. Past that point it can be fooled, so each prime needs a proof.
          The site uses elliptic curve primality proving (ECPP). It turns the question “is this number
          prime?” into the same question about a smaller number, again and again, until the number is
          small enough for the fast test. The steps form a certificate: slow to find, but quick for
          anyone to check. Finding it is why the list slows to a crawl out there.
        </p>
      </DepthSection>

      <DepthSection
        id="independent-checks"
        title={titleOf("independent-checks")}
        deeper={
          <>
            <p>
              Below 3.3 × 10²⁴, the checker runs its own Miller–Rabin test on every prime, written in
              TypeScript, with as many of the 13 bases as the number’s size needs. Above it, it checks
              each prime’s certificate step by step. Numbers the C code throws out are checked too. Each
              comes with evidence the checker can confirm: a small factor, a “witness” base, or a test
              it can run again. So a prime thrown out by mistake would stop the list, instead of quietly
              going missing.
            </p>
            <Callout kind="note">
              <p>
                How sure is that? Every prime shown has a proof that was checked independently. Below 3.3
                × 10²⁴, that rests on a published computation of how far 13 bases are enough. Software
                can’t rule out a hardware fault, or the same mistake made twice, but the prover and the
                checker would have to make it in two languages with no code in common.
              </p>
            </Callout>
          </>
        }
        underTheHood={
          <>
            <p>
              The checks are written in TypeScript and share no code with the C engine. The
              certificate checker is <KeyFigure>under 200 lines</KeyFigure>, plus the Miller–Rabin test the chain ends
              with; the prover is <KeyFigure>over 4,000 lines</KeyFigure> of C, tuned for speed. The checker redoes
              every step with plain curve arithmetic, and refuses any division that has no
              inverse modulo <em>N</em>, since that could only happen if <em>N</em> were
              composite. So a mistake in the prover would show up as a certificate that fails
              the check, and the list would stop there.
            </p>
            <p>
              Checking a thrown-out number is cheap: one division for a factor, or one modular
              exponentiation (raising a number to a power, modulo <em>n</em>) for a witness
              base. A number BPSW threw out is checked by running its square or Lucas test
              again.
            </p>
            <p>
              The check takes <KeyFigure>about 1 ms per batch</KeyFigure> near a million. For bigger primes it’s split
              between several background workers: about 3 ms a batch near 2⁶³ on a laptop. It
              shows separately under “checked”, and never counts toward the speed.
            </p>
          </>
        }
        turtles={
          <>
            <p>For each step, the checker confirms, modulo <em>N</em>, that:</p>
            <ul>
              <li>
                <em>N</em> shares no factor with 6;
              </li>
              <li>
                <em>a</em>, <em>b</em> and the point’s coordinates are in range;
              </li>
              <li>
                the curve isn’t degenerate (4<em>a</em>³ + 27<em>b</em>² has an inverse);
              </li>
              <li>
                the point is on the curve;
              </li>
              <li>
                <em>q</em> &gt; (<em>N</em><sup>¼</sup> + 1)², worked out in whole numbers, so it
                may refuse a <em>q</em> right at the edge but never accepts one that’s too
                small;
              </li>
              <li>
                <em>q</em> times the point is the curve’s identity point.
              </li>
            </ul>
            <p>
              Since <em>q</em> is prime, which the next step proves, the point’s order is
              exactly <em>q</em>. Each step’s <em>N</em> must be the step before’s <em>q</em>,
              and the chain must end on a number below 3.3 × 10²⁴ that the checker’s own
              Miller–Rabin test proves prime.
            </p>
            <Callout kind="careful">
              <p>
                Point arithmetic modulo a number that might be composite is a trap: a step can
                hold modulo one factor and fail modulo another. So every addition checks that its
                denominator has an inverse modulo <em>N</em>, and that two points aren’t equal
                modulo some factors but not others. Either would mean <em>N</em> is composite, and
                the step is refused. The checker shares nothing with the prover, not even the
                arithmetic: it uses JavaScript’s BigInt, while the prover uses its own 32-bit
                limbs in C.
              </p>
            </Callout>
            <p>
              Certificates are checked in plain background workers, not on the sieve’s threads,
              a group at a time as primes come in. A prime goes into the cache of proven primes
              only once its certificate has passed.
            </p>
          </>
        }
      >
        <p>
          Every prime the site shows is checked twice. The C code finds it. A separate checker,
          written in TypeScript and sharing no code with the C code, then checks the evidence. Below
          3.3 × 10²⁴ the checker runs Miller–Rabin again. Above it, it checks the prime’s certificate
          step by step. If the two ever disagreed, the site would stop with an error instead of
          showing the number.
        </p>
      </DepthSection>

      <DepthSection
        id="gpu-proofs"
        title={titleOf("gpu-proofs")}
        deeper={
          <>
            <p>
              Each step of a proof needs an elliptic curve whose number of points, its order, is a large
              prime times small factors. The prover finds many candidate orders and divides out their
              small prime factors until what’s left is a large probable prime. That dividing, called
              stripping, is the same small question over and over: does this small prime divide this
              order? A GPU can answer billions of those a second.
            </p>
            <ScrollableTable label="Speed with and without the GPU">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Where</th>
                    <th scope="col">CPU only</th>
                    <th scope="col">With the GPU</th>
                    <th scope="col">Faster by</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>The list, near 10⁶⁰</td>
                    <td>331 primes/s</td>
                    <td>328 primes/s</td>
                    <td>— (not used)</td>
                  </tr>
                  <tr>
                    <td>The list, near 10⁸⁰</td>
                    <td>96 primes/s</td>
                    <td>101 primes/s</td>
                    <td>1.05×</td>
                  </tr>
                  <tr>
                    <td>The list, near 10¹⁰⁰</td>
                    <td>36.5 primes/s</td>
                    <td>46.8 primes/s</td>
                    <td>1.28×</td>
                  </tr>
                  <tr>
                    <td>The list, near 10¹⁵⁰</td>
                    <td>5.7 primes/s</td>
                    <td>8.9 primes/s</td>
                    <td>1.56×</td>
                  </tr>
                  <tr>
                    <td>The list, near 10²⁰⁰</td>
                    <td>1.3 primes/s</td>
                    <td>2.5 primes/s</td>
                    <td>1.89×</td>
                  </tr>
                  <tr>
                    <td>The list, near 10³⁰⁰</td>
                    <td>0.20 primes/s</td>
                    <td>0.38 primes/s</td>
                    <td>1.88×</td>
                  </tr>
                  <tr>
                    <td>One 160-digit proof</td>
                    <td>0.46 s</td>
                    <td>0.41 s</td>
                    <td>1.14×</td>
                  </tr>
                  <tr>
                    <td>One 175-digit proof</td>
                    <td>0.86 s</td>
                    <td>0.61 s</td>
                    <td>1.41×</td>
                  </tr>
                  <tr>
                    <td>One 200-digit proof</td>
                    <td>1.27 s</td>
                    <td>0.91 s</td>
                    <td>1.40×</td>
                  </tr>
                  <tr>
                    <td>One 300-digit proof</td>
                    <td>7.4 s</td>
                    <td>4.4 s</td>
                    <td>1.68×</td>
                  </tr>
                  <tr>
                    <td>One 500-digit proof</td>
                    <td>68 s</td>
                    <td>32 s</td>
                    <td>2.08×</td>
                  </tr>
                </tbody>
              </table>
            </ScrollableTable>
            <Callout kind="note">
              <p>
                Measured on one laptop with an Apple M4 chip, in Chromium, with 9 threads for the
                list; the single proofs are averages over 12 primes at 160 and 175 digits, 6 at 200, 3
                at 300 and 1 at 500. Your device will differ, so the gap may be bigger or smaller.
              </p>
            </Callout>
            <p>
              The GPU is used by default where the browser has WebGPU on a real graphics chip, except in
              Firefox for now, where proofs were seen to hang, so it starts off there. A switch in the
              stats on the home page turns it on or off. The choice is kept in this browser and applies
              to the prime checker and random primes too. Where WebGPU isn’t available, or only runs in
              software on the processor, the switch is greyed out and the CPU does everything.
            </p>
          </>
        }
        underTheHood={
          <>
            <h3 id="gpu-small-numbers">Why the CPU wins for small numbers</h3>
            <p>
              Each trip to the GPU and back costs <KeyFigure>about 2 milliseconds</KeyFigure>, even for a small batch.
              For a small number, stripping is only a small part of a proof, so the trip costs
              more than it saves. Below about 75 digits, every step of every proof stays on the
              CPU. From there the GPU strips with every prime up to a million, and from about
              145 digits up to ten million. Going deeper costs more GPU time than it saves.
            </p>
            <p>
              A single proof, on <Link href="/is-prime">the prime checker</Link> or{" "}
              <Link href="/random-prime">a random prime</Link>, has nothing else to do while it
              waits for the GPU, so it only pays further out. Measured on <code>/is-prime</code>,
              one proof per freshly loaded page, 12 primes of each size: with the GPU, 135- and
              150-digit proofs took about as long in all, faster for some primes and slower for
              others, while 160-digit ones were 1.14× faster and 175-digit ones 1.41× faster. So a
              single proof uses the GPU only from 160 digits.
            </p>
          </>
        }
        turtles={
          <>
            <p>
              Stripping deeper pays twice. More orders turn out usable, so the prover tries
              fewer curves. And each usable <em>q</em> tends to be smaller, so the chain is
              shorter. On one 300-digit prime, stripping to 10⁷ instead of 10⁵ took the chain{" "}
              <KeyFigure>from 30 steps to 22</KeyFigure>. On the CPU, though, deeper stripping costs more than it
              saves, so the site hands it to the GPU.
            </p>
            <p>
              The GPU’s part is a shader written in WGSL, WebGPU’s language. Each GPU thread
              takes one small prime <em>p</em> and runs it along an order, one 32-bit limb at a
              time from the least significant, keeping a running remainder <em>t</em>. GPUs
              divide slowly, so it never divides. Each step works out (<em>t</em> + limb) ÷ 2³²
              modulo <em>p</em>, which Montgomery’s trick does with multiplications alone: add
              the multiple of <em>p</em> that makes the low 32 bits zero, then drop them. After
              all <em>L</em> limbs, <em>t</em> is the order ÷ 2<sup>32<em>L</em></sup> modulo <em>p</em>,
              which is zero exactly when <em>p</em> divides the order. The one constant it
              needs, −1/<em>p</em> modulo 2³², the shader works out itself by Newton’s method.
              WGSL has no 64-bit integers, so each 32 × 32-bit product is put together from
              16-bit halves.
            </p>
            <p>
              On a laptop’s Apple M4 GPU, that runs at <KeyFigure>about 55 billion limb steps a second</KeyFigure>, at
              300 digits. A first version used the GPU’s remainder operator and managed about 5
              billion; one using floating-point reciprocals reached about 44 billion. Primes go
              out in chunks timed to take about 30 ms each, well clear of browsers’ limits on
              long GPU work.
            </p>
            <p>
              The GPU runs in a worker of its own, and the CPU never sits waiting for it if it
              can help it: each thread runs two provers, so while one waits for its orders to
              come back, the other works. At first the GPU ran on the prime worker’s own thread,
              which was busy proving, so its answers sat there until a pause. In its own worker
              they came back about three times sooner, and the list near 10¹⁰⁰ went from 1.02
              times as fast as the CPU alone to 1.36 times.
            </p>
            <Callout kind="key-idea">
              <p>
                Nothing the GPU says is trusted. Every factor it reports is checked with one
                division on the CPU, and one order in 64 is also divided by every prime up to
                10,000 on the CPU, to catch a factor it missed. If either check fails, or the GPU
                reports an error, it’s switched off until the page reloads, and the CPU carries
                on. Even a wrong answer could only slow a proof down: the certificate is still
                checked step by step.
              </p>
            </Callout>
            <p>
              Every call to the GPU also has a deadline: {GPU_CALL_TIMEOUT_MS / 1000} seconds.
              The longest calls measured take about 70 ms on the M4, and about 15 times that on
              a software GPU, so the deadline is only reached when something is wrong. In
              Firefox, proofs were seen to freeze with the GPU on: the answers never came back,
              and nothing reported an error. Now a call that misses the deadline counts as an
              error like any other. The GPU is switched off, its orders are stripped on the CPU,
              and the proof carries on with nothing lost.
            </p>
            <p>
              The GPU could take on another part of a proof: the square roots modulo <em>N</em> that
              finding curves needs. That was built as an experiment and measured. After the
              faster square roots on the CPU, it made a single 300-digit proof only about 1.2
              times faster and the list near 10³⁰⁰ about 1.06 times, and it slowed both down for
              smaller numbers. Not worth the extra code, so the site doesn’t do it.
            </p>
          </>
        }
      >
        <p>
          A GPU, the graphics chip in a computer or phone, can run thousands of small calculations at
          once. Proving a large prime involves a great many of one kind: checking which small primes
          divide some large numbers. Where your browser supports WebGPU on a real graphics chip, the
          site hands that work to the GPU, but only for numbers big enough that it was measured to
          help. A switch on the home page turns it off.
        </p>
      </DepthSection>

      <DepthSection
        id="displaying-long-primes"
        title={titleOf("displaying-long-primes")}
        deeper={
          <>
            <p>
              Rows are <KeyFigure>44 pixels</KeyFigure> tall. That fixed height is what lets the list draw only the rows near
              the screen, while still knowing exactly where every row is. So a long prime can’t wrap
              onto a second line. It’s shortened at the commas, keeping as many groups of three digits
              as fit from each end, and the first and last groups always stay. The popup shows every
              digit, how many there are, and a Copy button. Position labels, like “≈ #7,291,…”, are
              shortened the same way.
            </p>
          </>
        }
        underTheHood={
          <>
            <p>
              How much fits is worked out without measuring each row. The primes are set in a
              font where every digit has the same width, so the list measures a digit, a comma
              and the “…” once, and again when the window changes size. The rest is arithmetic.
              A shortened prime is read out as it’s shown, plus how many digits it has, and its
              popup has every digit. Primes that fit are left exactly as they are. The frontier
              and records under the counter work the same way.
            </p>
          </>
        }
        turtles={
          <>
            <Callout kind="careful">
              <p>
                Very long numbers break things you’d expect to just work. The browser’s own number
                formatting, <code>Intl.NumberFormat</code>, gives up on long BigInts: in Chromium
                it throws “Internal error. Icu error.” from <KeyFigure>999,001 digits</KeyFigure>. So the site groups
                digits with its own code, which gives the same result at any size. The popup had a
                problem of its own. It was drawn as one element per group of digits, and a
                million-digit number took <KeyFigure>nearly three minutes</KeyFigure> to open. It’s now built as a single
                string, with a possible line break after each comma, and opens in about 2.5
                seconds.
              </p>
            </Callout>
            <p>
              On a wide screen the position label sits beside the prime. If both don’t fit, the
              label gets whatever the whole prime leaves, but at least 40% of the row if it
              needs it, and both are shortened in the middle.
            </p>
          </>
        }
      >
        <p>
          Every row in the list has the same height. When a prime is too long to fit on one line, its
          middle digits are replaced with “…”, keeping groups of digits from each end:
          18,446,744,…,551,629. Tapping or clicking a shortened prime shows the whole number.
        </p>
      </DepthSection>

      <DepthSection
        id="measuring-speed"
        title={titleOf("measuring-speed")}
        deeper={
          <>
            <p>
              The counter only counts time spent finding primes. When you stop scrolling, the worker
              rests, and the counter keeps its last value instead of falling to zero. It averages over
              recent batches: <KeyFigure>at least 3 seconds of work</KeyFigure>, and at most 32 batches, so it still reacts
              when things slow down. Measuring that precisely takes some care, because browsers
              deliberately blur their clocks.
            </p>
          </>
        }
        underTheHood={
          <>
            <p>
              Browsers deliberately round <code>performance.now()</code>, the clock pages use
              for timing, because a precise clock can help fingerprint a visitor or carry out
              timing attacks like Spectre. Without special setup it often ticks in steps of 0.1
              ms or more. Early batches of small primes finish faster than that, so a batch
              usually measures 0 ms, or one whole step. Dividing 500 primes by a time that’s
              mostly rounding gives a counter that leaps around by 10×.
            </p>
            <Callout kind="key-idea">
              <p>
                Two things fix it. Averaging over many batches evens out the rounding, and batches
                that measured 0 ms still count. And the site is cross-origin isolated: it sends
                the <code>Cross-Origin-Opener-Policy</code> and <code>Cross-Origin-Embedder-Policy</code> headers,
                promising to load only resources that allow it. In return the browser gives it a
                much finer clock. In Chrome the steps went <KeyFigure>from 0.1 ms to 0.005 ms</KeyFigure>. The same
                promise is what lets the sieve use threads.
              </p>
            </Callout>
            <p>
              Setting up after a big jump is timed separately and left out, so the counter shows
              steady speed: building base primes, which can take a moment, and the short timing
              runs that decide when to split a segment across threads or sieve partially.
              Proving does count, since once the sieve alone isn’t enough, finding a prime means
              proving it. The separate check before anything is shown never counts. A prime kept
              from an earlier proof wasn’t found just now, so it doesn’t count either. Below one
              prime a second, the counter shows how long each prime takes, like “42 s per
              prime”, since a rate there would just read 0.
            </p>
          </>
        }
        turtles={
          <>
            <p>
              Far out, primes arrive one or a few at a time as each is proven, and every piece
              counts as an entry in the counter’s window. That’s why the window needs at least 3
              seconds of work: with a shorter one, the counter near 10¹⁰⁰ jumped between 2 and
              33 primes a second.
            </p>
            <p>
              The counter also drives the heat. The CPU drawing starts to warm at 10 million
              primes a second and is fully hot at 100,000, on a log scale. From there the
              meltdown takes over, also on a log scale, until one prime every 10 minutes. Once
              primes take a minute each, Stop becomes “Give up”. All of it follows the counter,
              which keeps its last value when the worker rests, so stopping doesn’t cool
              anything down.
            </p>
          </>
        }
      >
        <p>
          The counter at the top of the home page shows how many primes your computer finds per
          second. Near the start it reads in <KeyFigure>the hundreds of thousands</KeyFigure>, or millions on a fast
          computer. As the primes grow, each one takes longer to find, and the number falls. Once a
          single prime takes more than a second, the counter shows the time per prime instead.
        </p>
      </DepthSection>
      {/* before the first paint: the reader's depth (lib/readingDepth.ts) */}
      <ApplyDepthScript />

      {/* 14: the fun facts moved to their own page; the old anchor lands here */}
      <p id="fun-facts">
        <Link href="/fun-facts" className="link-card">Fun facts about primes have a page of their own →</Link>
      </p>

      <p className="mt-12 border-t border-rule pt-6 text-muted">
        Want to see it in action? <Link href="/">Start scrolling</Link>, or read{" "}
        <Link href="/about">about the site</Link>.
      </p>
    </Article>
  );
}
