import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { STAR_CHART_HEIGHT, STAR_CHART_MARGIN, chainStars, chainSummary, digitAxisTop, initialQuality, starDescription } from "./certificateChart.ts";
import { SOFTWARE_RENDERER_NAMES } from "./gpuAdapter.ts";
import { certificatePathFor } from "./listedAnswers.ts";
import { SHOWCASE_PRIME, showcaseCertificate } from "./showcaseCertificate.ts";

describe("the certificate /how-it-works shows", () => {
  it("is the committed one for 2⁶⁰⁷ − 1, and the site's checker accepts it", () => {
    const { prime, steps } = showcaseCertificate();
    assert.equal(prime, SHOWCASE_PRIME);
    assert.equal(steps.length, 19);
  });

  it("stops the build if the file is tampered with: a changed coordinate", () => {
    const json = JSON.parse(readFileSync(certificatePathFor(SHOWCASE_PRIME), "utf8"));
    json.steps[3].y = String(BigInt(json.steps[3].y) + 1n);
    const file = path.join(mkdtempSync(path.join(tmpdir(), "showcase-")), "certificate.json");
    writeFileSync(file, JSON.stringify(json));
    assert.throws(() => showcaseCertificate(file), /doesn't prove 2\^607 − 1: the point isn’t on the curve/);
  });

  it("becomes a chain of 20 stars, sized by digits, the last proven by Miller–Rabin", () => {
    const stars = chainStars(showcaseCertificate().steps);
    assert.deepEqual(stars.map(({ digits }) => digits), [183, 178, 168, 160, 148, 142, 138, 128, 124, 120, 111, 102, 88, 76, 71, 62, 50, 39, 30, 17]);
    for (let index = 1; index < stars.length; index++) {
      assert.ok(stars[index].radius < stars[index - 1].radius, "smaller numbers, smaller stars");
      assert.equal(stars[index].value, stars[index - 1].step!.orderPrime, "each q is the next N");
    }
    assert.equal(stars.at(-1)!.step, null);
    assert.equal(chainSummary(stars), "19 steps, from 183 digits down to a 17-digit prime that Miller–Rabin proves.");
  });
});

describe("the chart's layout is literal", () => {
  it("across by place in the chain (evenly), up by digits on an axis from 0", () => {
    const stars = chainStars(showcaseCertificate().steps);
    const gaps = stars.slice(1).map((star, index) => star.x - stars[index].x);
    for (const gap of gaps) assert.ok(Math.abs(gap - gaps[0]) < 1e-9, "one place, one step across");
    assert.equal(digitAxisTop(183), 200);
    const plotBottom = STAR_CHART_HEIGHT - STAR_CHART_MARGIN.bottom;
    const height = plotBottom - STAR_CHART_MARGIN.top;
    for (const star of stars) assert.ok(Math.abs(plotBottom - star.y - (star.digits / 200) * height) < 1e-9, `${star.digits} digits`);
  });

  it("says what each number is: a step's N and its q, or the last one, proven by Miller–Rabin", () => {
    const stars = chainStars(showcaseCertificate().steps);
    assert.equal(starDescription(stars[0], 20), "Number 1 of 20: N of step 1, 183 digits; its step points to a 178-digit q.");
    assert.equal(starDescription(stars[19], 20), "Number 20 of 20: the last one, 17 digits, proven prime by Miller–Rabin, so it needs no curve.");
  });
});

describe("the 3D view's starting quality", () => {
  const desktop = { cores: 10, memoryGiB: 8, renderer: "ANGLE (Apple, ANGLE Metal Renderer: Apple M4, Unspecified Version)" };
  it("is full on a capable device, phones included, and light on a weak one or with software WebGL", () => {
    assert.equal(initialQuality(desktop, SOFTWARE_RENDERER_NAMES), "full");
    assert.equal(initialQuality({ ...desktop, cores: 4 }, SOFTWARE_RENDERER_NAMES), "light");
    assert.equal(initialQuality({ ...desktop, memoryGiB: 4 }, SOFTWARE_RENDERER_NAMES), "light");
    // a phone with a capable GPU starts full: a narrow screen alone isn't a reason
    assert.equal(initialQuality({ cores: 6, memoryGiB: 6, renderer: "Apple GPU" }, SOFTWARE_RENDERER_NAMES), "full");
    assert.equal(initialQuality({ ...desktop, renderer: "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)" }, SOFTWARE_RENDERER_NAMES), "light");
    // what a browser doesn't say doesn't count against it
    assert.equal(initialQuality({ cores: undefined, memoryGiB: undefined, renderer: undefined }, SOFTWARE_RENDERER_NAMES), "full");
  });
});
