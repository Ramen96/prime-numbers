import Link from "next/link";
import { pageMetadata } from "@/lib/pageMetadata";
import { AUTHOR_NAME, AUTHOR_URL, SITE_URL } from "@/lib/site";
import { Article } from "../components/Article";
import { APPLY_DEPTH_SCRIPT } from "@/lib/howItWorksDepth";
import { CodeBlock } from "../components/CodeBlock";
import { DepthSection } from "../components/DepthSection";
import { DepthSwitch } from "../components/DepthSwitch";
import { JsonLd } from "../components/JsonLd";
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
  return (
    <Article
      title={PAGE_HEADLINE}
      lead="The math and engineering behind an infinite list of primes that your own computer calculates as you scroll."
    >
      <JsonLd data={TECH_ARTICLE_DATA} />
      <DepthSwitch />
      <nav aria-label="On this page" className="my-8 rounded-md border border-rule p-4 text-sm">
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
            <p>
              To test whether a number <em>n</em> is prime, you can try dividing it by smaller numbers.
              You only need to go up to its square root, √<em>n</em>. If <em>n</em> isn’t prime, it
              splits into two factors, and they can’t both be bigger than √<em>n</em>, so the smaller
              one is at most √<em>n</em>. To test 1,000,003, divisors up to 1,000 are enough. Only prime
              divisors need trying, since any other divisor is a product of smaller primes that would
              have been found first.
            </p>
            <p>
              <Link href="/what-is-a-prime-number">For a gentler introduction, see What is a prime number? →</Link>
            </p>
          </>
        }
        underTheHood={
          <>
            <p>
              The obvious way to test whether <code>n</code> is prime is to try dividing it by every
              number below it. You can stop much sooner. If <code>n</code> isn’t prime, it splits into
              two factors, and they can’t both be bigger than √n:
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
              So if nothing up to √n divides <code>n</code>, nothing above it will either: its partner
              factor would have been found already. To test 1,000,003 you only need to try divisors up
              to 1,000. You can go further and try only <em>prime</em> divisors, since any composite
              divisor would have been caught by one of its prime factors first.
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
            <p>
              The catch is memory: the sieve needs a place for every number up to the limit. Sieving up
              to a trillion that way would need a trillion places.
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
              This is how the site’s background worker finds primes, in C compiled to WebAssembly.
              Memory stays flat because the scratch buffer is the same size for every segment,
              wherever it is on the number line (it even skips even numbers, which halves it). Only
              the list of base primes grows, with the square root of the numbers: covering everything
              up to 2⁶⁴ takes every prime below 2³², about 203 million of them. To fit, they’re stored
              as the gaps between them, halved (every gap after 2 is even), one byte each. The worker
              keeps that list and extends it only when the numbers get big enough to need more, up
              to a point it measures on your device (see below).
            </p>
            <p>
              On a device with several cores, the sieve runs on several threads at once: one fewer
              than the cores, so the page keeps one for scrolling. A batch of 500 primes almost always
              fits in a single segment, so the threads don’t each take a segment of their own. They
              share one, each crossing off with its own slice of the base primes, and their marks are
              combined at the end. Splitting only pays once a segment needs a lot of base primes, so
              the worker measures where that starts on your device. Building the base primes is split
              the other way: each thread sieves a whole segment of its own. Threads need shared
              memory, which browsers allow only on cross-origin isolated pages; where they can’t
              start, the worker sieves on one thread instead. The primes are the same either way,
              just slower, and the “threads” line under the counter shows which you have. The
              Miller–Rabin tests described below are shared between the threads too.
            </p>
          </>
        }
        turtles={
          <>
            <p>
              To sieve near <em>x</em> completely, the worker needs every prime up to √<em>x</em>,
              which gets slower and takes more memory as <em>x</em> grows. So past a point, it stops
              doing that. It sieves with only a small set of base primes, which crosses off most
              composites, and proves each number that survives with a Miller–Rabin test: the same
              deterministic test the site uses to check every prime before it’s shown (see{" "}
              <a href="#independent-checks">how the site checks its own answers</a>), written again
              in C. Proving a prime costs about
              the same however large the sieve was, so this soon wins by a long way: near 2⁶³ on a laptop, about
              2 ms a batch instead of 39 ms, and 4 MB of base primes instead of 150 MB.
            </p>
            <p>
              Where that point is depends on your device, so the worker measures it. The first time
              you go past 2³², it times real batches both ways at 2³⁶, 2⁴⁰, 2⁴⁴ and so on, stopping
              where the partial sieve is clearly faster, then tries a few sizes for the small set of
              base primes and keeps the fastest. Past 2⁶⁴, where the arithmetic changes, it times
              those sizes again. Both ways must find exactly the same primes, or the site stops with
              an error, so every measurement is also a check. That proof only holds below
              3,317,044,064,679,887,385,961,981 (about 3.3 × 10²⁴). Past it, each number the sieve
              can’t cross off needs a real primality proof, which has{" "}
              <a href="#proving-huge-primes">its own section below</a>.
            </p>
            <p>
              How much memory that is comes from your device, not from the code: a quarter of its
              memory where the browser reports it (browsers report at most 8 GB, so at most 2 GB).
              Staying within it is better than the browser closing the tab. Where
              the browser doesn’t say, the worker keeps growing until an allocation fails, at most to
              the 4 GB a WebAssembly module can address, and then puts its base primes back exactly
              as they were. The threaded sieve’s shared memory has to be reserved in full up front,
              so it’s sized from the same budget; some browsers won’t reserve much (iOS Safari refuses
              4 GB), so where one says no, the worker asks for half, then half again. Before a jump,
              it works out the least
              memory the base primes could possibly need; if even that won’t fit, it skips building
              them and sieves partially straight away. A WebAssembly module’s memory never shrinks,
              so if a worker has grown large, jumping somewhere smaller starts a fresh one to give the
              memory back.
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
              The 1,500 primes are three batches of 500. Scroll down until the bottom of the screen is
              60% of the way through the last batch, and the worker is asked for the next 500. They’re
              added at the end, and the first batch is dropped. Scrolling up works the same way in
              reverse, and stops at 2. When rows are added or dropped above you, the list moves its
              scroll position by exactly the same amount, so the primes on screen don’t jump.
            </p>
            <p>
              Three batches, not two, keep the screen in the middle batch after every change, far from
              both points where a new batch is fetched. With two, scrolling back and forth near an edge
              would keep fetching and dropping the same batches. Only the rows near the screen are
              actually drawn, so the page stays light however long the list is.
            </p>
          </>
        }
        underTheHood={
          <>
            <p>
              Scrolling back up recomputes primes the page has already seen, on purpose. Storing them
              all would make memory grow forever. Recomputing keeps memory flat and only costs CPU,
              which is the whole point of the site anyway. The one exception is past 3.3 × 10²⁴, where
              each prime needs a <a href="#proving-huge-primes">proof</a> that can take minutes: there
              the worker keeps the primes it has proven, up to about 16 MB of them, oldest dropped
              first, so scrolling back doesn’t prove them all again. Only the rows near the screen are
              actually drawn, so the number of elements on the page stays small too.
            </p>
            <p>
              The worker only computes when the buffer asks for more, so it never races ahead into
              numbers nobody has scrolled to. When it is working, it runs flat out in background
              threads, leaving one core free, so the page stays responsive.
            </p>
          </>
        }
      >
        <p>
          The list never ends, but the page holds at most 1,500 primes at a time: the 500 around the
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
              The simpler <em>x</em> / ln <em>x</em>, often quoted, is about 37,000 times further off
              here.
            </p>
            <p>
              <Link href="/?jump=1000000000000">See it live: jump to a trillion →</Link>
            </p>
            <h3 id="estimated-positions">How the site estimates a prime’s position after a jump</h3>
            <p>
              After a jump to, say, a trillion, the site doesn’t know how many primes it skipped:
              counting them would mean finding all 37.6 billion. So it estimates once. The first prime
              the jump finds gets li of that prime, rounded, and every other row counts exactly up or
              down from it. Jumping to a trillion lands on 1,000,000,000,039, labelled ≈
              #37,607,950,282: about 38,000 too high, or roughly 0.0001%. Scroll all the way back to 2,
              and every label becomes exact again.
            </p>
            <p>
              <Link href="/?jump=1000000000">Try it: jump to a billion and look for the “≈” →</Link>
            </p>
          </>
        }
        underTheHood={
          <>
            <h3 id="ramanujan-series">Computing li(x) with Ramanujan’s series</h3>
            <p>
              The integral above can’t be computed directly with a calculator button. The site uses a
              series found by Srinivasa Ramanujan, which converges quickly for every <code>x</code>{" "}
              it needs:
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
              Here γ ≈ 0.5772 is the Euler–Mascheroni constant. It looks fearsome, but it’s a loop.
              Each term reuses the previous one, so there are no giant powers or factorials:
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
              Past 10³⁰⁰, li(x) is too big for a JavaScript number, so the site switches to the
              asymptotic expansion{" "}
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
              , with <em>K</em> where its terms are smallest, and does the final multiplication by{" "}
              <em>x</em> in <code>BigInt</code>.
            </p>
          </>
        }
      >
        <p>
          Primes get rarer as numbers grow. Below 100, one number in four is prime. Near a trillion,
          about one in 28 is. A formula called the logarithmic integral, li(<em>x</em>), estimates how many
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
            <p>
              Past 9,007,199,254,740,991, JavaScript numbers round: <code>2**53 + 1</code> comes out as
              9,007,199,254,740,992. A prime finder that rounded would show wrong primes, so the page
              never uses ordinary numbers for primes. Every prime goes from the C code to the screen as
              a <code>BigInt</code>, which in Chrome can hold about 323 million digits.
            </p>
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
            <p>
              The first prime past 2⁶⁴, 18,446,744,073,709,551,629, is three limbs, 13, 0 and 1, because
              it equals 13 + 0 · 2³² + 1 · 2⁶⁴.
            </p>
          </>
        }
        underTheHood={
          <>
            <p>
              There’s no fixed maximum: a number gets as many limbs as it needs. The first prime past
              2⁶⁴, 18,446,744,073,709,551,629, is three limbs: 13, 0 and 1, because it equals 13 + 0 ·
              2³² + 1 · 2⁶⁴. The sieve needs only a few operations on these: compare, add or subtract a
              small number (to step from one window to the next), a square root that may round up
              but never down (to know which base primes a window needs), and the one that does the
              real work, <strong>big mod small</strong>. The tests run the big-number code below 2⁶⁴
              too, where it has to find exactly the same primes as the fast path.
            </p>
            <h3 id="big-mod-small">Where a base prime lands: big mod small</h3>
            <p>
              To cross off the multiples of a base prime <em>p</em> in a window starting at{" "}
              <code>low</code>, the sieve needs the first multiple of <em>p</em> at or after{" "}
              <code>low</code>, and that comes from the remainder <code>low mod p</code>. It’s long
              division done one limb at a time, from the most significant down, the way you’d divide
              by hand one digit at a time, except that each digit is 32 bits:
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
              The first multiple is then <em>p</em> − <em>r</em> past <code>low</code> (or right at it
              if <em>r</em> is 0). Segments hold only odd numbers, so if that lands on an even
              number, it moves on by one more <em>p</em>.
            </p>

            <h3 id="small-inner-loop">Why the inner loop never touches a big number</h3>
            <p>
              Everything after that is small. A window covers 65,536 numbers, so every position in
              it is an offset below 65,536, and the marking loop is the same one the fast path uses:
              start at the first offset and step by <em>p</em>. The big-number arithmetic happens
              once per base prime per window, never once per multiple. Primes leave the sieve the
              same way: the window’s first prime as limbs, and every other prime as a small offset
              from it. JavaScript rebuilds each one as a <code>BigInt</code>, most significant limb
              first, with <code>(result &lt;&lt; 32n) | limb</code>, so no prime ever passes through an
              ordinary JavaScript number.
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
              batch on one thread about five times faster: from 2.6 seconds to under half a second.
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
          JavaScript, the language this page runs in, stores ordinary numbers exactly only up to
          9,007,199,254,740,991, about 9 quadrillion. Past that, it starts rounding, and a list of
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
              below 3,317,044,064,679,887,385,961,981. That number is itself composite and passes all
              13, which is why the line is there.
            </p>
            <p>
              Past it, each number the sieve can’t rule out goes through two stages. First, a fast
              filter: the Baillie–PSW test (BPSW). Most composites fail it at once, and a fail is a
              proof. A pass only makes a number a probable prime: no composite is known to pass, but
              nobody has proven that none does. Then the proof itself, with ECPP, which produces the
              certificate.
            </p>
            <p>
              On a laptop, on one thread, a proof takes about 0.06 seconds at 100 digits, 0.8 seconds at
              200 and 6 seconds at 300. While a prime is being proven, the row at that end of the list
              says “proving primality…”, with how long it has taken so far.
            </p>
            <p>
              <Link href="/random-prime">Want to see one? Get a random prime, with its certificate →</Link>
            </p>
            <p>
              <Link href="/is-prime">Or check a number of your own: is it prime? →</Link>
            </p>
          </>
        }
        underTheHood={
          <>
            <p>
              This is where the machine really starts losing. Measured natively on a laptop, on one
              thread, a proof takes about 0.06 seconds at 100 digits, 0.8 seconds at 200 and 6
              seconds at 300. Each thread proves a different prime at once, and each prime appears as
              soon as it and every prime before it are proven and checked. Meanwhile the row at that
              end of the list says “proving primality…”, with how long the prime has taken and how far
              down its chain has got. Stop pauses a proof instead of throwing it away: scroll on, or jump back, and it
              carries on where it was. Once primes take a minute or more each, the button says “Give
              up” instead. It does the same thing.
            </p>
            <p>
              Then a real proof, with <strong>elliptic curve primality proving</strong> (ECPP, after
              Atkin and Morain). Take a curve <em>y</em>² = <em>x</em>³ + <em>ax</em> + <em>b</em>{" "}
              modulo <em>N</em>, and a point <em>Q</em> on it. Suppose that adding <em>Q</em> to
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
              Then <em>N</em> is prime. Take any prime factor <em>p</em> of <em>N</em>. Modulo{" "}
              <em>p</em>, the point still has order <em>q</em>, so the curve modulo <em>p</em> has at
              least <em>q</em> points. Hasse’s theorem says it has at most (√<em>p</em> + 1)², so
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
            <p>
              Every prime factor of <em>N</em> is bigger than √<em>N</em>, which only a prime allows.
              That turns proving <em>N</em> into proving <em>q</em>, a smaller number, so the prover
              repeats the step on <em>q</em>, and again, until the number is below 3.3 × 10²⁴, where
              Miller–Rabin finishes the job. The list of curves, points and <em>q</em>s is a{" "}
              <strong>certificate</strong>: anyone can check it without redoing the search.
            </p>
            <p>
              The hard part is finding a curve whose number of points has a large prime factor. ECPP
              builds one from a discriminant <em>D</em> with 4<em>N</em> = <em>t</em>² + |<em>D</em>|
              <em>v</em>², using a root of a Hilbert class polynomial modulo <em>N</em>. The site
              computes those polynomials as it needs them, cheapest first, instead of keeping a
              table, so no table can run out. If a chain gets stuck, the prover backs up and tries
              another way down. A composite that slipped past Baillie–PSW never gets a certificate:
              it would stay pending, and the list would wait there rather than show it.
            </p>
          </>
        }
      >
        <p>
          Below about 3.3 × 10²⁴, a 25-digit number, a fast test called Miller–Rabin is known to give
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
            <p>
              How sure is that? Every prime shown has a proof that was checked independently. Below 3.3
              × 10²⁴, that rests on a published computation of how far 13 bases are enough. Software
              can’t rule out a hardware fault, or the same mistake made twice, but the prover and the
              checker would have to make it in two languages with no code in common.
            </p>
          </>
        }
        underTheHood={
          <>
            <p>
              Before a batch is shown, every prime in it is checked again by a completely separate
              method: a Miller–Rabin test, written in TypeScript and sharing no code with the C sieve.
              With the first 13 primes as its test bases, it’s proven never to call a composite prime
              below about 3.3 × 10²⁴; past that, each prime’s{" "}
              <a href="#proving-huge-primes">certificate</a> is checked instead. If the two ever disagreed, the
              site would stop with an error rather than show the disputed number. Once it sieves
              partially, the C side runs its own Miller–Rabin test too (see{" "}
              <a href="#segmented-sieve">the segmented sieve</a>), and every number it
              throws out comes with evidence: a small factor, or a “witness” base. The TypeScript side
              checks that evidence again, with one division or one modular exponentiation, so a prime
              thrown out by mistake would stop the list with an error instead of quietly going
              missing. The check takes about 1 ms per batch near a million. For big primes it’s split
              between several background workers, about 3 ms near 2⁶³ on a laptop. It appears separately under “checked” and doesn’t count toward the speed.
            </p>
            <p>
              Each certificate is then checked by a separate checker in TypeScript, written to be
              small enough to read, sharing no code with the C prover. It redoes every step with
              plain curve arithmetic and refuses any division that has no inverse modulo{" "}
              <em>N</em>, since that could only happen if <em>N</em> were composite. If a certificate
              doesn’t hold, the list stops with an error. So every prime shown past 3.3 × 10²⁴ has a
              proof that was checked independently. Software can’t rule out a hardware fault, or the
              same mistake made twice, but prover and checker would have to make it in two languages
              with no code in common.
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
            <p>
              Measured on one laptop with an Apple M4 chip, in Chromium, with 9 threads for the
              list; the single proofs are averages over 12 primes at 160 and 175 digits, 6 at 200, 3
              at 300 and 1 at 500. Your device will differ, so the gap may be bigger or smaller.
            </p>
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
              For a small number, stripping is only a small part of a proof, and every trip to the
              GPU and back costs about 2 milliseconds, even for a small batch. So below about 75
              digits, every step of every proof stays on the CPU. From there the GPU strips to a
              million, and from about 145 digits to ten million. Going deeper costs more GPU time
              than it saves.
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
              Stripping deeper pays twice. More orders turn out usable, so the prover tries fewer
              curves, and each usable <em>q</em> tends to be smaller, so the chain is shorter. On
              one 300-digit prime, stripping to 10⁷ instead of 10⁵ took the chain from 30 steps to
              22. On the CPU, though, deeper stripping costs more than it saves. So the site hands it
              to the GPU, through <strong>WebGPU</strong>: a shader, written in WGSL, gives each GPU
              thread one prime and runs it along an order one 32-bit limb at a time, using Montgomery
              reduction so it never needs a division. On a laptop’s Apple M4 GPU, that’s about
              50 billion limb steps a second.
            </p>
            <p>
              The GPU runs in a worker of its own, and the CPU never sits waiting for it if it can
              help it: each thread runs two provers, so while one waits for its orders to come back,
              the other works. Nothing the GPU says is trusted. Every factor it reports is checked
              with one division on the CPU, and one order in 64 is also divided by every prime up to
              10,000 on the CPU, to catch a factor it missed. If either check fails, the GPU reports
              an error, or an answer doesn’t come back within 5 seconds, it’s switched off until the
              page reloads, and the CPU carries on.
              Even a wrong answer could only slow a proof down: the certificate is still checked
              step by step, as above.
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
              Rows are 44 pixels tall. That fixed height is what lets the list draw only the rows near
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
              How much fits is worked out without measuring each row. The primes are set in a font
              where every digit has the same width, so the list measures a digit, a comma and the
              “…” once, and again when the window changes size; the rest is arithmetic. Screen readers
              always get the whole number, and primes that fit are left exactly as they are. The
              frontier and records under the counter work the same way.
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
              recent batches: at least 3 seconds of work, and at most 32 batches, so it still reacts
              when things slow down. Measuring that precisely takes some care, because browsers
              deliberately blur their clocks.
            </p>
          </>
        }
        underTheHood={
          <>
            <p>
              Browsers deliberately round <code>performance.now()</code>, because precise timers can
              be used for fingerprinting and for timing attacks like Spectre. Without special setup,
              the steps are often 0.1 ms or coarser. Early batches of small primes finish faster than
              that, so a single batch usually measures 0 ms, or one whole step. Dividing 500 primes by
              a duration that’s mostly rounding error gives a counter that leaps around by 10×.
            </p>
            <p>Two fixes:</p>
            <ul>
              <li>
                <strong>Average over a window.</strong> The counter divides the total primes from
                recent batches by their total measured time, keeping enough batches to cover at least
                3 seconds (and at most 32 batches, so it still reacts when things slow down). Batches
                that measured 0 ms still count. Across many batches the rounding evens out, and far out,
                where primes arrive one or a few at a time, the counter is an average rather than a
                reading of the last one.
              </li>
              <li>
                <strong>Cross-origin isolation.</strong> The site sends the{" "}
                <code>Cross-Origin-Opener-Policy</code> and <code>Cross-Origin-Embedder-Policy</code>{" "}
                headers. In exchange for only loading resources it’s allowed to, the page gets a much
                finer timer. In Chrome it went from 0.1 ms steps to 0.005 ms.
              </li>
            </ul>
            <p>
              The counter measures the time spent finding primes, not wall-clock time: when you stop
              scrolling, the worker rests and the counter keeps its last value instead of sinking to
              zero. Setting up after a big jump is timed separately and left out, so the counter shows
              steady speed: building base primes, which can take a noticeable moment, and the brief
              timing runs that decide when to split a segment across threads or sieve partially. Once
              it sieves partially, finding a prime includes proving it, with Miller–Rabin or past
              3.3 × 10²⁴ an elliptic curve certificate, so that time counts; the separate check before
              anything is shown never does. A prime kept from an earlier proof wasn’t found just now,
              so it doesn’t count either. Below one prime a second, the counter shows how long each
              prime takes instead, like “42 s per prime”, since a rate there would just read 0.
            </p>
          </>
        }
      >
        <p>
          The counter at the top of the home page shows how many primes your computer finds per
          second. Near the start it reads in the hundreds of thousands, or millions on a fast
          computer. As the primes grow, each one takes longer to find, and the number falls. Once a
          single prime takes more than a second, the counter shows the time per prime instead.
        </p>
      </DepthSection>
      {/* before the first paint: the reader's depth (lib/howItWorksDepth.ts) */}
      <script dangerouslySetInnerHTML={{ __html: APPLY_DEPTH_SCRIPT }} />

      {/* 14: the fun facts moved to their own page; the old anchor lands here */}
      <p id="fun-facts">
        <Link href="/fun-facts">Fun facts about primes have a page of their own →</Link>
      </p>

      <p className="mt-12 border-t border-rule pt-6 text-muted">
        Want to see it in action? <Link href="/">Start scrolling</Link>, or read{" "}
        <Link href="/about">about the site</Link>.
      </p>
    </Article>
  );
}
