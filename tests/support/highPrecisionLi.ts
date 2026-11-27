// li(x) to about 80 significant digits, in BigInt fixed point, as an
// independent reference for the tests: Ramanujan's series (the same series as
// lib/primes/logarithmicIntegral.ts, but exact arithmetic instead of doubles),
// with logarithms from the atanh series. Checked against OEIS A057752 for every
// power of ten to 10²⁹ (lib/primeCountChart.test.ts).

/** Fixed point: a value v stands for v / SCALE. */
const SCALE = 10n ** 90n;
/** The Euler–Mascheroni constant to 80 digits. */
const EULER_MASCHERONI = 57721566490153286060651209008240243104215933593992359880576723488486772677766467n * 10n ** 10n;

/** 2·atanh(1/q) in fixed point: ln((q + 1) / (q − 1)). */
function twiceAtanhOfReciprocal(q: bigint): bigint {
  let sum = 0n;
  let power = SCALE / q; // 1/q^(2k+1)
  for (let k = 1n; power !== 0n; k += 2n) {
    sum += power / k;
    power /= q * q;
  }
  return 2n * sum;
}

const LN2 = twiceAtanhOfReciprocal(3n); // ln(4/2)
const LN10 = 3n * LN2 + twiceAtanhOfReciprocal(9n); // ln 8 + ln(10/8)

/** ln of a fixed-point value of at least 1. */
function lnFixed(value: bigint): bigint {
  let halvings = 0n;
  let reduced = value;
  while (reduced >= 2n * SCALE) {
    reduced /= 2n;
    halvings++;
  }
  // ln y = 2·atanh((y − 1)/(y + 1)), with y in [1, 2)
  const z = ((reduced - SCALE) * SCALE) / (reduced + SCALE);
  const zSquared = (z * z) / SCALE;
  let sum = 0n;
  let power = z;
  for (let k = 1n; power !== 0n; k += 2n) {
    sum += power / k;
    power = (power * zSquared) / SCALE;
  }
  return 2n * sum + halvings * LN2;
}

/** ln x for a whole number x ≥ 1, in fixed point. */
function lnWhole(x: bigint): bigint {
  const digits = x.toString().length;
  const exponent = BigInt(Math.max(digits - 1, 0));
  return lnFixed((x * SCALE) / 10n ** exponent) + exponent * LN10;
}

function integerSquareRoot(value: bigint): bigint {
  if (value < 2n) return value;
  let estimate = 1n << BigInt(Math.ceil(value.toString(2).length / 2));
  for (;;) {
    const better = (estimate + value / estimate) >> 1n;
    if (better >= estimate) return estimate;
    estimate = better;
  }
}

/** li(x) for a whole number x ≥ 3, as a fixed-point value over `LI_SCALE`. */
export function highPrecisionLi(x: bigint): bigint {
  const lnX = lnWhole(x);
  let sum = 0n;
  let power = lnX; // (ln x)^n / (n! · 2^(n−1))
  let oddReciprocalSum = 0n; // 1 + 1/3 + 1/5 + …
  for (let n = 1n; ; n++) {
    if (n > 1n) power = (power * lnX) / (2n * n * SCALE);
    if (n % 2n === 1n) oddReciprocalSum += SCALE / n;
    const term = (power * oddReciprocalSum) / SCALE;
    sum += n % 2n === 1n ? term : -term;
    if (n * SCALE > lnX && term === 0n) break;
  }
  const rootX = integerSquareRoot(x * SCALE * SCALE); // √x in fixed point
  return EULER_MASCHERONI + lnFixed(lnX) + (rootX * sum) / SCALE;
}

export const LI_SCALE = SCALE;

/** li(x) rounded to the nearest whole number. */
export function roundedHighPrecisionLi(x: bigint): bigint {
  return (highPrecisionLi(x) + LI_SCALE / 2n) / LI_SCALE;
}
