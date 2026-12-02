import { expect, test, type Page } from "@playwright/test";

// The certificate view in /how-it-works' proofs section (CertificateView.tsx,
// CertificateExplorer.tsx, certificateScene.ts; CLAUDE.md, After completion 3f):
// the static chart in the HTML; three.js fetched only when the view is on screen
// and the browser has WebGL; the keyboard; reduced motion; the full window as a
// modal dialog (Esc and Shrink back, focus kept inside and given back); small screens.

const EXPLORER = '[data-testid="certificate-explorer"]';

/** Records whether any script with three.js in it has been fetched. */
function watchForThree(page: Page): () => boolean {
  let fetched = false;
  page.on("response", async (response) => {
    if (!/\.js(\?|$)/.test(response.url())) return;
    try {
      if ((await response.text()).includes("WebGLRenderer")) fetched = true;
    } catch {
      // a response with no body to read (a redirect): not three.js
    }
  });
  return () => fetched;
}

async function openTheView(page: Page) {
  await page.goto("/how-it-works?level=3");
  await page.locator(EXPLORER).scrollIntoViewIfNeeded();
  await expect(page.locator(EXPLORER)).toHaveAttribute("data-status", "ready", { timeout: 30_000 });
}

test.describe("the certificate view on /how-it-works", () => {
  test("is in the built HTML: the intro, the chain's summary, the static chart and every step", async ({ request }) => {
    const html = (await (await request.get("/how-it-works")).text()).replaceAll("<!-- -->", "");
    expect(html).toContain("the certificate this site’s prover found for 2⁶⁰⁷ − 1");
    expect(html).toContain("ECPP works on any prime, so it makes a good");
    expect(html).toContain("19 steps, from 183 digits down to a 17-digit prime that Miller–Rabin proves.");
    expect(html).toContain('data-testid="certificate-star-chart"');
    expect(html.match(/<circle/g)!.length).toBeGreaterThanOrEqual(20);
    expect(html).toContain("Each line joins a number to the next one down");
    expect(html).not.toContain("only layout");
  });

  test("three.js isn't fetched until the view is on screen, and then it is", async ({ page }) => {
    const threeFetched = watchForThree(page);
    await page.goto("/how-it-works?level=1"); // the view is in a closed level
    await page.waitForTimeout(1500);
    expect(threeFetched()).toBe(false);
    await openTheView(page);
    expect(threeFetched()).toBe(true);
    await expect(page.getByTestId("certificate-star-chart")).toBeHidden(); // the 3D view replaced it
  });

  test("without WebGL: the static chart stays, says why, and three.js is never fetched", async ({ page }) => {
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        return type.startsWith("webgl") ? null : (getContext as (...args: unknown[]) => unknown).call(this, type, ...rest);
      } as typeof getContext;
    });
    const threeFetched = watchForThree(page);
    await page.goto("/how-it-works?level=3");
    await page.locator(EXPLORER).scrollIntoViewIfNeeded();
    await expect(page.locator(EXPLORER)).toHaveAttribute("data-status", "no-webgl");
    await expect(page.getByText("The 3D view needs WebGL, which this browser doesn’t offer.")).toBeVisible();
    await expect(page.getByTestId("certificate-star-chart")).toBeVisible();
    await page.waitForTimeout(1000);
    expect(threeFetched()).toBe(false);
  });

  test("buttons and the keyboard do everything: fly to a star, open its step, turn the torus, back to the overview", async ({ page }) => {
    await openTheView(page);
    const described = page.getByTestId("certificate-described");
    await expect(described).toHaveText("Number 1 of 20: N of step 1, 183 digits; its step points to a 178-digit q.");
    await page.getByRole("button", { name: "Next star" }).click();
    await page.getByRole("button", { name: "Next star" }).click();
    await expect(described).toHaveText("Number 3 of 20: N of step 3, 168 digits; its step points to a 160-digit q.");
    await page.getByTestId("certificate-stage").focus();
    await page.keyboard.press("Enter");
    await expect(described).toHaveText("Step 3 of 19.");
    await expect(page.getByTestId("certificate-stage")).toHaveAttribute("data-open-step", "3");
    const facts = page.getByTestId("certificate-step-facts");
    await expect(facts).toContainText("(168 digits)");
    await expect(facts).toContainText("(160 digits)");
    await expect(page.getByText("so this picture is the same for every step")).toBeVisible();
    await page.getByRole("button", { name: "Turn the torus left" }).click(); // the step stays open
    await expect(described).toHaveText("Step 3 of 19.");
    await page.getByRole("button", { name: "Back to the overview" }).click();
    await expect(described).toHaveText("Number 3 of 20: N of step 3, 168 digits; its step points to a 160-digit q.");
    while (await page.getByRole("button", { name: "Next star" }).isEnabled()) await page.getByRole("button", { name: "Next star" }).click();
    await expect(described).toContainText("Number 20 of 20: the last one");
    await expect(page.getByRole("button", { name: "Open this step" })).toBeDisabled(); // Miller–Rabin proves it: no curve
  });

  test("free flight: holding W flies up to a star and opens its step, and flying away closes it", async ({ page }) => {
    await openTheView(page);
    const stage = page.getByTestId("certificate-stage");
    await page.getByRole("button", { name: "Next star" }).click(); // to just outside star 2's reach, facing it
    await expect(page.getByTestId("certificate-described")).toContainText("Number 2 of 20");
    await page.waitForTimeout(1600); // the flight there
    await stage.focus();
    await page.keyboard.down("w");
    await expect(stage).toHaveAttribute("data-open-step", "2", { timeout: 10_000 });
    await page.keyboard.up("w");
    await expect(page.getByTestId("certificate-described")).toHaveText("Step 2 of 19.");
    await page.keyboard.down("s");
    await expect(stage).not.toHaveAttribute("data-open-step", /\d/, { timeout: 15_000 });
    await page.keyboard.up("s");
    await expect(page.getByTestId("certificate-described")).toContainText("Number");
  });

  test("flying in from Next star opens that star's own step, not a neighbour's, along the chain", async ({ page }) => {
    // the chain bends in depth, so a path in can pass near a neighbour: the reach is short enough that it never opens one
    await openTheView(page);
    const stage = page.getByTestId("certificate-stage");
    for (const star of [6, 12, 19]) {
      await page.getByRole("button", { name: "Back to the overview" }).click();
      while (await page.getByRole("button", { name: "Previous star" }).isEnabled()) await page.getByRole("button", { name: "Previous star" }).click();
      for (let move = 1; move < star; move++) await page.getByRole("button", { name: "Next star" }).click();
      await page.waitForTimeout(1600);
      await stage.focus();
      await page.keyboard.down("w");
      await expect(stage, `star ${star}`).toHaveAttribute("data-open-step", String(star), { timeout: 10_000 });
      await page.keyboard.up("w");
    }
  });

  test("in the full window the wheel flies: the nearest star becomes the chosen one", async ({ page }) => {
    await openTheView(page);
    await page.getByTestId("certificate-expand").click();
    const described = page.getByTestId("certificate-described");
    const before = await described.textContent();
    const box = (await page.getByTestId("certificate-stage").boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    for (let turn = 0; turn < 8; turn++) await page.mouse.wheel(0, -400);
    await expect(described).not.toHaveText(before!);
  });

  test("with reduced motion, zooming in cuts straight to the step (no animation frames)", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(() => {
      const original = window.requestAnimationFrame.bind(window);
      (window as unknown as { frames: number }).frames = 0;
      window.requestAnimationFrame = (callback) => {
        (window as unknown as { frames: number }).frames++;
        return original(callback);
      };
    });
    await openTheView(page);
    await page.waitForTimeout(500);
    const before = await page.evaluate(() => (window as unknown as { frames: number }).frames);
    await page.getByTestId("certificate-stage").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("certificate-described")).toHaveText("Step 1 of 19.");
    await page.waitForTimeout(800);
    // a zoom animates for 650 ms, about 40 frames; reduced, the scene asks for none (a few may come from elsewhere)
    expect(await page.evaluate(() => (window as unknown as { frames: number }).frames) - before).toBeLessThan(5);
  });

  test("full window: a modal dialog covering the page, focus kept inside, Esc and Shrink back close it, the zoom kept", async ({ page }) => {
    await openTheView(page);
    const scrollBefore = await page.evaluate(() => window.scrollY);
    const expandButton = page.getByTestId("certificate-expand");
    await expandButton.click();
    const dialog = page.getByTestId("certificate-dialog");
    expect(await dialog.evaluate((element) => element.matches(":modal"))).toBe(true);
    const viewport = page.viewportSize()!;
    const box = (await dialog.boundingBox())!;
    expect([Math.round(box.x), Math.round(box.y), Math.round(box.width), Math.round(box.height)]).toEqual([0, 0, viewport.width, viewport.height]);
    await expect(page.getByRole("button", { name: "Shrink back" })).toBeVisible();
    // Tab and Shift+Tab never leave the dialog: they wrap round
    for (const key of [...Array(12).fill("Tab"), ...Array(12).fill("Shift+Tab")]) {
      await page.keyboard.press(key);
      expect(await page.evaluate(() => Boolean(document.activeElement?.closest("dialog"))), key).toBe(true);
    }
    // zoom into a step, then Esc: inline again, still at that step, focus back on the button
    await page.getByTestId("certificate-stage").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("certificate-described")).toHaveText("Step 1 of 19.");
    await page.keyboard.press("Escape");
    expect(await dialog.evaluate((element) => element.matches(":modal"))).toBe(false);
    await expect(page.getByTestId("certificate-described")).toHaveText("Step 1 of 19.");
    await expect(expandButton).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");
    // and Shrink back does the same
    await expandButton.click();
    await page.getByRole("button", { name: "Shrink back" }).click();
    expect(await dialog.evaluate((element) => element.matches(":modal"))).toBe(false);
    await expect(expandButton).toBeFocused();
  });

  test("the tour, in words, is in the built HTML: all nine stops, with the torus caption's honest wording", async ({ request }) => {
    const html = (await (await request.get("/how-it-works")).text()).replaceAll("<!-- -->", "");
    const words = html.slice(html.indexOf('data-testid="tour-in-words"'), html.indexOf("</details>", html.indexOf('data-testid="tour-in-words"')));
    expect(words).toContain("The tour, in words");
    expect(words.match(/<li>/g)).toHaveLength(9);
    expect(words).toContain("The 3D donut is a picture of that gluing, not the curve’s exact geometry, and Q isn’t on it.");
    expect(words).toContain("Here q has 178 digits, far more than (N^¼ + 1)², which has 92.");
  });

  test("the tour: starts only when asked, steps with Back and Next, shows the step's numbers at the check, and Explore freely ends it", async ({ page }) => {
    await openTheView(page);
    const caption = page.getByTestId("certificate-described");
    await expect(page.getByTestId("tour-play")).toHaveCount(0); // nothing runs until asked
    await page.getByTestId("tour-start").click();
    await expect(caption).toContainText("1 of 9: The constellation.");
    await expect(page.getByTestId("tour-play")).toHaveText("Pause");
    await page.getByTestId("tour-play").click();
    await expect(page.getByTestId("tour-play")).toHaveText("Play");
    for (let stop = 2; stop <= 5; stop++) await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(caption).toContainText("5 of 9: The check. Here q has 178 digits, far more than (N^¼ + 1)², which has 92.");
    await expect(page.getByTestId("certificate-step-facts")).toContainText("(178 digits)");
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await expect(caption).toContainText("4 of 9: Q and its order.");
    await page.getByRole("button", { name: "Explore freely" }).click();
    await expect(page.getByTestId("tour-start")).toBeVisible();
    await expect(caption).not.toContainText("of 9:");
  });

  test("flying your own way breaks off the tour", async ({ page }) => {
    await openTheView(page);
    await page.getByTestId("tour-start").click();
    await page.getByTestId("certificate-stage").focus();
    await page.keyboard.press("w");
    await expect(page.getByTestId("tour-start")).toBeVisible();
  });

  test("playing, the tour moves on by itself", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "slow: once is enough");
    test.setTimeout(30_000);
    await openTheView(page);
    await page.getByTestId("tour-start").click();
    await expect(page.getByTestId("certificate-described")).toContainText("2 of 9: The first star.", { timeout: 12_000 });
  });

  test("with reduced motion, the tour doesn't play by itself, and the torus is shown finished, without the gluing", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(() => {
      const original = window.requestAnimationFrame.bind(window);
      (window as unknown as { frames: number }).frames = 0;
      window.requestAnimationFrame = (callback) => {
        (window as unknown as { frames: number }).frames++;
        return original(callback);
      };
    });
    test.setTimeout(45_000);
    await openTheView(page);
    await page.getByTestId("tour-start").click();
    await expect(page.getByTestId("tour-play")).toHaveCount(0);
    // left alone for longer than a stop lasts, it stays put: no autoplay (Next would pause it anyway, so wait first)
    await page.waitForTimeout(9_000);
    await expect(page.getByTestId("certificate-described")).toContainText("1 of 9:");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByTestId("certificate-described")).toContainText("3 of 9: What an elliptic curve is.");
    await page.waitForTimeout(500);
    const before = await page.evaluate(() => (window as unknown as { frames: number }).frames);
    await page.waitForTimeout(1500);
    // the gluing would ask for a frame on every one of its 5 seconds' frames; a few may come from elsewhere
    expect(await page.evaluate(() => (window as unknown as { frames: number }).frames) - before).toBeLessThan(5);
  });

  for (const width of [320, 280]) {
    test(`nothing scrolls sideways at ${width} px, inline or full window, and every control is 44 px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await openTheView(page);
      const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(await overflow()).toBe(0);
      for (const button of await page.locator(`${EXPLORER} button:visible`).all()) expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await page.getByTestId("certificate-expand").click();
      await page.getByTestId("certificate-stage").focus();
      await page.keyboard.press("Enter");
      expect(await overflow()).toBe(0);
      const stage = (await page.getByTestId("certificate-stage").boundingBox())!;
      expect(stage.width).toBeLessThanOrEqual(width);
      for (const button of await page.locator(`${EXPLORER} button:visible`).all()) expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    });
  }
});
