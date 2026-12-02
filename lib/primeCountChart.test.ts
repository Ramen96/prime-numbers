import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  PUBLISHED_LI_GAPS,
  PUBLISHED_PRIME_COUNTS,
  SCHOENFELD_FROM,
  UNCONDITIONAL_UP_TO,
  gapAt,
  log10Of,
  powerOfTenExponent,
  publishedPointsBeyond,
  samplePoints,
  schoenfeldBound,
  superscript,
} from "./primeCountChart.ts";
import { estimatePrimeOrdinal, logarithmicIntegral } from "./primes/logarithmicIntegral.ts";
import { primalityTableBelow } from "./primes/sieveOfEratosthenes.ts";
import { LI_SCALE, highPrecisionLi, roundedHighPrecisionLi } from "../tests/support/highPrecisionLi.ts";

describe("the published tables", () => {
  it("count the primes below 10ⁿ: the plain sieve agrees up to 10⁷", () => {
    const isPrime = primalityTableBelow(10 ** 7 + 1);
    let count = 0;
    for (let value = 0, exponent = 0; value <= 10 ** 7; value++) {
      count += isPrime[value];
      if (value === 10 ** exponent) assert.equal(PUBLISHED_PRIME_COUNTS[exponent++], BigInt(count), `π(10^${exponent - 1})`);
    }
  });

  it("give li(10ⁿ) − π(10ⁿ): exactly where an ordinary number holds li closely enough, and close at every size", () => {
    for (let exponent = 1; exponent <= 29; exponent++) {
      const li = logarithmicIntegral(10n ** BigInt(exponent));
      const gap = li - Number(PUBLISHED_PRIME_COUNTS[exponent]);
      if (exponent <= 12) assert.equal(BigInt(Math.round(li)) - PUBLISHED_PRIME_COUNTS[exponent], PUBLISHED_LI_GAPS[exponent], `10^${exponent}`);
      // the table rounds li (up to 0.5 off), and a double's li is off by up to about 1e-14 of li here (measured)
      else assert.ok(Math.abs(gap - Number(PUBLISHED_LI_GAPS[exponent])) < Math.max(1, li * 1e-13), `10^${exponent}`);
    }
  });

  it("lie under Schoenfeld's bound wherever it applies", () => {
    for (let exponent = 4; exponent <= 29; exponent++)
      assert.ok(Number(PUBLISHED_LI_GAPS[exponent]) < schoenfeldBound(10 ** exponent), `10^${exponent}`);
  });
});

describe("Schoenfeld's bound", () => {
  it("is √x · ln x / (8π), from 2,657, proven without the hypothesis to 1.101 × 10²⁶", () => {
    assert.equal(SCHOENFELD_FROM, 2657);
    assert.equal(UNCONDITIONAL_UP_TO, 1.101e26);
    assert.ok(Math.abs(schoenfeldBound(1e12) - 1_099_403) < 1);
    assert.ok(Math.abs(schoenfeldBound(1e29) / 8.40183e14 - 1) < 1e-5);
  });
});

describe("samplePoints", () => {
  it("gives 20 points a decade, whole numbers, ascending, with the powers of ten", () => {
    const points = samplePoints(10n ** 12n);
    assert.equal(points[0], 10n);
    assert.equal(points.at(-1), 10n ** 12n);
    assert.equal(points.filter((point) => point >= 10n ** 3n && point < 10n ** 4n).length, 20);
    for (let index = 1; index < points.length; index++) assert.ok(points[index] > points[index - 1]);
    for (let exponent = 1n; exponent <= 12n; exponent++) assert.ok(points.includes(10n ** exponent));
    assert.ok(points.includes(3_162_000n) && points.includes(31_620n), "√10 to three significant figures");
  });

  it("starts after `from` when asked", () => {
    assert.deepEqual(samplePoints(10n ** 9n, 10n ** 8n + 1n).slice(0, 2), [112_200_000n, 125_900_000n]);
  });
});

describe("the chart's helpers", () => {
  it("know a power of ten, take log₁₀ of any size, and write exponents", () => {
    assert.equal(powerOfTenExponent(10n ** 29n), 29);
    assert.equal(powerOfTenExponent(1n), 0);
    assert.equal(powerOfTenExponent(20n), null);
    assert.ok(Math.abs(log10Of(10n ** 400n) - 400) < 1e-12);
    assert.ok(Math.abs(log10Of(3n * 10n ** 20n) - Math.log10(3e20)) < 1e-12);
    assert.equal(superscript(29), "²⁹");
  });

  it("show published points only beyond what was counted, with their published gaps", () => {
    const points = publishedPointsBeyond(10n ** 10n);
    assert.deepEqual(points.map(({ x }) => powerOfTenExponent(x)), Array.from({ length: 19 }, (_, index) => index + 11));
    assert.equal(gapAt(points.at(-1)!), 4_551_193_622_464);
  });
});

describe("the figures /riemann-hypothesis quotes", () => {
  it("at 10¹²: a gap of 38,263, a bound of about 1.1 million, 29 times bigger", () => {
    assert.equal(PUBLISHED_LI_GAPS[12], 38_263n);
    assert.equal(Math.round(schoenfeldBound(1e12) / 1e5) / 10, 1.1);
    assert.equal(Math.round(schoenfeldBound(1e12) / 38_263), 29);
  });

  it("at 10²⁹: a gap of about 4.6 trillion, a bound of about 840 trillion, 185 times bigger", () => {
    assert.equal(Math.round(Number(PUBLISHED_LI_GAPS[29]) / 1e11) / 10, 4.6);
    assert.equal(Math.round(schoenfeldBound(1e29) / 1e13) * 10, 840);
    assert.equal(Math.round(schoenfeldBound(1e29) / Number(PUBLISHED_LI_GAPS[29])), 185);
  });

  it("Johnston's range: zeros checked to 3 × 10¹² reach exactly 1.101 × 10²⁶ under his condition", () => {
    // T ≥ 9.06 · √(x / ln x) / ln ln x (arXiv 2109.02249, Theorem 3.2)
    const heightNeeded = (x: number) => (9.06 * Math.sqrt(x / Math.log(x))) / Math.log(Math.log(x));
    assert.ok(heightNeeded(UNCONDITIONAL_UP_TO) <= 3e12);
    assert.ok(heightNeeded(1.102e26) > 3e12, "and no further, to four figures");
  });

  it("a jump to a trillion: ≈ #37,607,950,282 on 1,000,000,000,039, about 38,000 high, under a bound of about 1.1 million", () => {
    // 1,000,000,000,039 is the first prime after 10¹²: trial division by every prime to 10⁶ (just over its square root)
    const prime = 1_000_000_000_039n;
    const isPrime = primalityTableBelow(1_000_001);
    const smallPrimes = Array.from({ length: 1_000_001 }, (_, value) => value).filter((value) => isPrime[value]).map(BigInt);
    const isPrimeNear = (candidate: bigint) => smallPrimes.every((divisor) => candidate % divisor !== 0n);
    assert.ok(isPrimeNear(prime));
    for (let candidate = 10n ** 12n + 1n; candidate < prime; candidate += 2n) assert.ok(!isPrimeNear(candidate), String(candidate));
    const position = PUBLISHED_PRIME_COUNTS[12] + 1n;
    assert.equal(estimatePrimeOrdinal(prime), 37_607_950_282n);
    assert.equal(Math.round(Number(estimatePrimeOrdinal(prime) - position) / 1000), 38);
    assert.equal(Math.round(schoenfeldBound(Number(prime)) / 1e5) / 10, 1.1);
  });

  it("167 years: Riemann's paper was 1859", () => {
    assert.equal(2026 - 1859, 167);
  });
});

describe("an independent high-precision li (tests/support/highPrecisionLi.ts)", () => {
  it("reproduces OEIS A057752 exactly at every power of ten to 10²⁹", () => {
    for (let exponent = 1; exponent <= 29; exponent++)
      assert.equal(roundedHighPrecisionLi(10n ** BigInt(exponent)) - PUBLISHED_PRIME_COUNTS[exponent], PUBLISHED_LI_GAPS[exponent], `10^${exponent}`);
  });

  it("puts the list’s labels past the bound near 1.6 × 10³³, and at every size tried from 2.5 × 10³⁴ (as /riemann-hypothesis says)", () => {
    const ratio = (x: bigint) => {
      // the difference in BigInt: as doubles, li near 10³⁵ would itself be off by about 10¹⁷
      const difference = estimatePrimeOrdinal(x) * LI_SCALE - highPrecisionLi(x);
      return Number((difference < 0n ? -difference : difference) / LI_SCALE) / schoenfeldBound(Number(x));
    };
    // tenths of a decade from 10³² to 10³⁵, as measured for the page
    const sizes = Array.from({ length: 31 }, (_, step) => {
      const exponent = 32 + step / 10;
      return BigInt(Math.round(10 ** (exponent - Math.floor(exponent)) * 1e6)) * 10n ** BigInt(Math.floor(exponent) - 6);
    });
    const past = sizes.filter((x) => ratio(x) >= 1);
    assert.ok(sizes.filter((x) => x < 1_500_000_000_000_000_000_000_000_000_000_000n).every((x) => ratio(x) < 1), "below 1.5 × 10³³: always within");
    assert.equal(Number(past[0]).toPrecision(2), "1.6e+33", "first past it");
    assert.ok(sizes.filter((x) => x >= 25_000_000_000_000_000_000_000_000_000_000_000n).every((x) => ratio(x) >= 1), "from 2.5 × 10³⁴: always past");
  });
});
