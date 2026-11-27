import { expect, test, type Page } from "@playwright/test";

// /riemann-hypothesis (CLAUDE.md, After completion 2d): every section and its
// sources in the built HTML; the chart drawn at build time, then counted on in
// the browser, every power of ten matching the published count; the shared
// depth; no sideways scrolling.

/** Opens the chart's table: a <summary>, so not a button by role. */
async function showTheNumbers(page: Page) {
  await page.getByTestId("prime-count-chart").locator("summary", { hasText: "Show the numbers" }).click();
}

const SECTION_IDS = ["prime-count-chart", "what-is-the-riemann-hypothesis", "riemann-hypothesis-and-primes", "the-2026-proof", "schoenfelds-bound", "li-on-this-site", "sources"];

test.describe("/riemann-hypothesis", () => {
  test("is in the built HTML: the status, every section, the chart's build-time counts and published values, and the sources", async ({ request }) => {
    // React marks where text and values meet with <!-- -->; the reader never sees them
    const html = (await (await request.get("/riemann-hypothesis")).text()).replaceAll("<!-- -->", "");
    expect(html).toContain("<title>The Riemann hypothesis and the primes: the 2026 proof and the prime count | Every Prime Number</title>");
    expect(html).toMatch(/Status on 26 November 2026: a proof written in the Lean proof language has been checked by computer/);
    expect(html).toContain("No complete human-readable proof has been published or refereed yet.");
    for (const id of SECTION_IDS) expect(html, id).toContain(`id="${id}"`);
    // counted at build time up to 10⁸, published beyond
    for (let exponent = 1; exponent <= 29; exponent++) expect(html, `10^${exponent}`).toContain(`data-testid="count-row-${exponent}"`);
    expect(html).toMatch(/count-row-8".*?5,761,455.*?when this page was built/s);
    expect(html).toMatch(/count-row-29".*?1,520,698,109,714,272,166,094,258,063.*?4,551,193,622,464.*?published/s);
    for (const source of ["https://alpo.ge/remark.pdf", "https://leanprover-community.github.io/blog/posts/riemann-hypothesis/", "https://arxiv.org/abs/2109.02249", "https://oeis.org/A006880"])
      expect(html).toContain(`href="${source}"`);
  });

  test("the chart counts on in the browser: 10⁹ and 10¹⁰ match the published counts, and Stop and Keep counting work", async ({ page }) => {
    test.setTimeout(240_000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await page.goto("/riemann-hypothesis");
    // counting starts once the chart is on screen
    await page.getByTestId("prime-count-chart").scrollIntoViewIfNeeded();
    const status = page.getByTestId("prime-count-status");
    await expect(status).toContainText("Counting… up to", { timeout: 30_000 });
    await showTheNumbers(page);
    const row9 = page.getByTestId("count-row-9");
    await expect(row9).toContainText("in your browser", { timeout: 120_000 });
    await expect(row9).toContainText("50,847,534");
    await expect(page.getByRole("status").filter({ hasText: "Counted up to" })).toContainText("primes.");

    await page.getByRole("button", { name: "Stop" }).click();
    await expect(status).toHaveText(/^Counted up to [\d,]+\.$/);
    await page.getByRole("button", { name: "Keep counting" }).click();
    await expect(status).toContainText("Counting… up to");
    await expect(page.getByTestId("count-row-10")).toContainText("in your browser", { timeout: 200_000 });
    await expect(page.getByTestId("count-row-10")).toContainText("455,052,511");
    expect(errors).toEqual([]);
  });

  test("shares the reader's depth with /how-it-works, and ?level= opens every level", async ({ page }) => {
    await page.goto("/how-it-works");
    await page.getByRole("group", { name: "How deep" }).getByText("Under the hood", { exact: true }).click();
    await page.goto("/riemann-hypothesis");
    await expect(page.getByRole("radio", { name: "Under the hood" })).toBeChecked();
    const open = () => page.evaluate(() => [...document.querySelectorAll<HTMLDetailsElement>("details[data-depth]")].map((details) => [details.dataset.depth, details.open]));
    expect((await open()).every(([depth, isOpen]) => isOpen === Number(depth) <= 3)).toBe(true);
    await page.goto("/riemann-hypothesis?level=4");
    expect((await open()).every(([, isOpen]) => isOpen)).toBe(true);
  });

  for (const width of [320, 280]) {
    test(`nothing scrolls sideways at ${width} px, with every level and the numbers open`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/riemann-hypothesis?level=4");
      await showTheNumbers(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      for (const control of await page.locator('[data-testid="prime-count-chart"] summary, [data-testid="prime-count-chart"] button').all())
        if (await control.isVisible()) expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    });
  }
});
