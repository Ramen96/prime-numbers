import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { chainStars } from "./certificateChart.ts";
import { hasseBoundDigits, integerRoot, tourStops } from "./certificateTour.ts";
import { showcaseCertificate } from "./showcaseCertificate.ts";
import { gluedPoint } from "./torusGluing.ts";

const sizes = { major: 0.62, minor: 0.25 };
const close = (a: number[], b: number[]) => a.every((value, index) => Math.abs(value - b[index]) < 1e-9);

describe("the torus's gluing (a picture of how every elliptic curve over ℂ is built)", () => {
  it("starts flat: every point of the grid in one plane", () => {
    for (const [u, v] of [[0, 0], [0.3, 0.8], [1, 1], [0.5, 0.5]]) assert.equal(gluedPoint(u, v, 0, 0, sizes)[2], 0);
  });

  it("rolled, glues one pair of opposite edges: v = 0 meets v = 1, while u = 0 and u = 1 stay apart", () => {
    for (const u of [0, 0.25, 0.7, 1]) assert.ok(close(gluedPoint(u, 0, 1, 0, sizes), gluedPoint(u, 1, 1, 0, sizes)), `u = ${u}`);
    assert.ok(!close(gluedPoint(0, 0.5, 1, 0, sizes), gluedPoint(1, 0.5, 1, 0, sizes)));
  });

  it("bent round, glues the other pair too, and is then exactly a torus of the stated sizes about the y axis", () => {
    for (const v of [0, 0.2, 0.5, 0.9]) assert.ok(close(gluedPoint(0, v, 1, 1, sizes), gluedPoint(1, v, 1, 1, sizes)), `v = ${v}`);
    for (const [u, v] of [[0.1, 0.3], [0.6, 0.85], [0.95, 0.05]]) {
      const [x, y, z] = gluedPoint(u, v, 1, 1, sizes);
      // a torus: distance from the y axis, less the major radius, and the height, make a circle of the minor radius
      assert.ok(Math.abs(Math.hypot(Math.hypot(x, z) - sizes.major, y) - sizes.minor) < 1e-9, `(${u}, ${v})`);
    }
  });

  it("never jumps: each stage starts where the one before ended", () => {
    const near = (a: number[], b: number[]) => a.every((value, index) => Math.abs(value - b[index]) < 1e-3);
    for (const [u, v] of [[0.2, 0.3], [0.8, 0.6], [0, 1]]) {
      assert.ok(near(gluedPoint(u, v, 1e-5, 0, sizes), gluedPoint(u, v, 0, 0, sizes)), `rolling starts flat at (${u}, ${v})`);
      assert.ok(near(gluedPoint(u, v, 1, 1e-6, sizes), gluedPoint(u, v, 1, 0, sizes)), `bending starts from the tube at (${u}, ${v})`);
    }
  });
});

describe("integerRoot and the (N^¼ + 1)² bound", () => {
  it("takes exact whole-number roots of any size", () => {
    assert.equal(integerRoot(10n ** 40n, 4), 10n ** 10n);
    assert.equal(integerRoot(10n ** 40n - 1n, 4), 10n ** 10n - 1n);
    assert.equal(integerRoot(2n ** 607n - 1n, 4) ** 4n <= 2n ** 607n - 1n, true);
    assert.equal((integerRoot(2n ** 607n - 1n, 4) + 1n) ** 4n > 2n ** 607n - 1n, true);
  });

  it("counts the digits of (N^¼ + 1)² when its bounds agree, and says nothing when they don't", () => {
    assert.equal(hasseBoundDigits(10n ** 8n), 5); // (100 + 1)² = 10,201, below 102² = 10,404
    assert.equal(hasseBoundDigits(2n ** 607n - 1n), 92);
    // t = 31,621: (t + 1)² = 999,950,884 has 9 digits and (t + 2)² − 1 = 1,000,014,128 has 10, so it can't say
    assert.equal(hasseBoundDigits(31621n ** 4n), null);
  });
});

describe("the tour", () => {
  const { steps } = showcaseCertificate();
  const stops = tourStops(chainStars(steps), "2⁶⁰⁷ − 1");

  it("has nine stops, from the constellation to free exploring", () => {
    assert.equal(stops.length, 9);
    assert.deepEqual(stops.map((stop) => stop.view.kind), ["overview", "star", "torus", "ring", "check", "link", "descend", "last", "overview"]);
  });

  it("quotes the certificate's own figures", () => {
    assert.match(stops[0].caption, /2⁶⁰⁷ − 1, a 183-digit prime/);
    assert.match(stops[1].caption, /183-digit number N/);
    assert.match(stops[4].caption, /q has 178 digits, far more than \(N\^¼ \+ 1\)², which has 92\./);
    assert.equal(steps[0].orderPrime.toString().length, 178);
    assert.match(stops[6].caption, /183 digits, 178, 168, … 30\./);
    assert.match(stops[7].caption, /has 17 digits, below 3\.3 × 10²⁴/);
  });

  it("is honest about the torus: built the same way for every curve, a picture of the gluing, and Q isn't on it", () => {
    const torus = stops[2].caption;
    for (const phrase of ["every elliptic curve is built the same way", "It’s the same for every step", "a picture of that gluing, not the curve’s exact geometry", "Q isn’t on it"])
      assert.ok(torus.includes(phrase), phrase);
  });
});
