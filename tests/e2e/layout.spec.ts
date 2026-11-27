import { expect, test, type Page } from "@playwright/test";
import { PrimeListPage } from "./primeListPage";

const MIN_TAP_TARGET_PX = 44;

async function expectNoHorizontalScrolling(page: Page) {
  const { contentWidth, viewportWidth } = await page.evaluate(() => ({
    contentWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
  }));
  expect(contentWidth).toBeLessThanOrEqual(viewportWidth);
}

test.describe("layout", () => {
  test("never scrolls horizontally, even with a long jump result", async ({ page }) => {
    const primeListPage = new PrimeListPage(page);
    await primeListPage.open();
    await expectNoHorizontalScrolling(page);
    await primeListPage.jumpTo("9,000,000,000,000,000"); // the widest, 16-digit primes
    await expectNoHorizontalScrolling(page);
  });

  test("Jump button and input are at least 44px tall", async ({ page }) => {
    const primeListPage = new PrimeListPage(page);
    await primeListPage.open();
    const jumpButton = page.getByRole("button", { name: "Jump" });
    for (const tapTarget of [primeListPage.jumpInput, jumpButton]) {
      const box = await tapTarget.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(MIN_TAP_TARGET_PX);
    }
  });

  test("header pieces don't overlap", async ({ page }) => {
    const primeListPage = new PrimeListPage(page);
    await primeListPage.open();
    const pieces = [
      page.getByRole("heading", { name: "Every Prime Number" }),
      page.getByText("primes per second"),
      primeListPage.jumpInput,
      primeListPage.primeList,
    ];
    const boxes = await Promise.all(pieces.map((piece) => piece.boundingBox()));
    for (let first = 0; first < boxes.length; first++) {
      for (let second = first + 1; second < boxes.length; second++) {
        const boxA = boxes[first]!;
        const boxB = boxes[second]!;
        const overlaps =
          boxA.x < boxB.x + boxB.width &&
          boxB.x < boxA.x + boxA.width &&
          boxA.y < boxB.y + boxB.height &&
          boxB.y < boxA.y + boxA.height;
        expect(overlaps, `piece ${first} overlaps piece ${second}`).toBe(false);
      }
    }
  });
});

test.describe("the speed counter", () => {
  // An 8-digit rate (10 million primes a second or more) is the widest it shows:
  // its font follows its box (16.5cqi), so it stays on one line at every width.
  for (const width of [320, 330, 340, 360, 1440]) {
    test(`keeps an 8-digit rate on one line at ${width} px`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "phone", "the widths are set here, so run once");
      await page.setViewportSize({ width, height: 800 });
      const primeListPage = new PrimeListPage(page);
      await primeListPage.open();
      const counter = page.getByText(/^primes per second$/i).locator("xpath=../preceding-sibling::div[1]");
      const firstRowTop = (await page.getByTestId("prime-row").first().boundingBox())!.y;
      // a real rate can't be forced, so the widest one is written in, as the meltdown tests force their values
      const { lines, counterTopBefore, counterTopAfter } = await counter.evaluate((element) => {
        const counterTopBefore = element.getBoundingClientRect().top;
        element.textContent = "88,888,888";
        const fontSize = parseFloat(getComputedStyle(element).fontSize);
        return { lines: Math.round(element.getBoundingClientRect().height / fontSize), counterTopBefore, counterTopAfter: element.getBoundingClientRect().top };
      });
      expect(lines).toBe(1);
      expect(counterTopAfter).toBe(counterTopBefore);
      expect((await page.getByTestId("prime-row").first().boundingBox())!.y).toBe(firstRowTop);
      await expectNoHorizontalScrolling(page);
    });
  }
});

test.describe("the phone nav bar", () => {
  test("never scrolls the page sideways, at any width from 280 to 420 px", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "phone", "the widths are set here, so run once");
    for (let width = 280; width <= 420; width += 10) {
      await page.setViewportSize({ width, height: 700 });
      await page.goto("/about");
      await expectNoHorizontalScrolling(page);
    }
  });
});

test.describe("content pages on narrow screens", () => {
  for (const width of [320, 280]) {
    test(`the content pages never scroll sideways at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const path of ["/how-it-works", "/about", "/fun-facts", "/what-is-a-prime-number", "/how-to-tell-if-a-number-is-prime", "/mersenne-primes", "/riemann-hypothesis"]) {
        await page.goto(path);
        await expectNoHorizontalScrolling(page);
      }
    });
  }

  test("the wide table on /how-it-works scrolls inside its own box, and the keyboard can reach it", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/how-it-works");
    const region = page.getByRole("region", { name: "Counting primes up to 10¹²" });
    await expect(region.getByRole("table")).toBeVisible();
    await expect(region).toHaveAttribute("tabindex", "0");
    const { content, visible } = await region.evaluate((box) => ({ content: box.scrollWidth, visible: box.clientWidth }));
    expect(content).toBeGreaterThan(visible); // it really is too wide here, and scrolls instead
  });
});

test.describe("layout on a 360px phone", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("the prime list itself never scrolls sideways, even with 16-digit primes", async ({ page }) => {
    const primeListPage = new PrimeListPage(page);
    await primeListPage.open();
    await primeListPage.jumpTo("9,000,000,000,000,000");
    const { contentWidth, visibleWidth } = await primeListPage.primeList.evaluate((list) => ({
      contentWidth: list.scrollWidth,
      visibleWidth: list.clientWidth,
    }));
    expect(contentWidth).toBeLessThanOrEqual(visibleWidth);
  });

  test("never scrolls horizontally", async ({ page }) => {
    const primeListPage = new PrimeListPage(page);
    await primeListPage.open();
    await expectNoHorizontalScrolling(page);
    await primeListPage.jumpTo("9,000,000,000,000,000"); // the widest, 16-digit primes
    await expectNoHorizontalScrolling(page);
  });
});

test.describe("layout on a very wide monitor", () => {
  test.use({ viewport: { width: 2560, height: 1440 } });

  test("keeps the list at a comfortable width, and centres sidebar and page together", async ({
    page,
  }) => {
    const primeListPage = new PrimeListPage(page);
    await primeListPage.open();
    const listBox = (await primeListPage.primeList.boundingBox())!;
    expect(listBox.width).toBeLessThanOrEqual(44 * 16);

    const sidebarBox = (await page.getByTestId("site-nav").boundingBox())!;
    const pageContentBox = (await page.locator("main").boundingBox())!;
    const spaceLeft = sidebarBox.x;
    const spaceRight = 2560 - (pageContentBox.x + pageContentBox.width);
    expect(Math.abs(spaceLeft - spaceRight)).toBeLessThanOrEqual(1);
  });
});

test.describe("home page fits the screen", () => {
  test("the counter, jump form and list fit on one screen below the nav", async ({
    page,
  }, testInfo) => {
    const primeListPage = new PrimeListPage(page);
    await primeListPage.open();
    await expectNoHorizontalScrolling(page);

    // On phones the page scrolls past the intro; at the bottom, the panel
    // should fill exactly the screen below the sticky nav bar.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const viewportHeight = page.viewportSize()!.height;
    const navBox = (await page.getByTestId("site-nav").boundingBox())!;
    const counterBox = (await page.getByText("primes per second").boundingBox())!;
    const listBox = (await primeListPage.primeList.boundingBox())!;

    expect(listBox.y + listBox.height).toBeCloseTo(viewportHeight, 0);
    if (testInfo.project.name === "phone") {
      expect(counterBox.y).toBeGreaterThanOrEqual(navBox.y + navBox.height);
    } else {
      // Desktop: the page itself never scrolls.
      const pageScrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
      expect(pageScrollHeight).toBeLessThanOrEqual(viewportHeight);
    }
  });
});

test("the counter shows a number shortly after load, without scrolling", async ({ page }) => {
  await page.goto("/");
  const counter = page.locator("header .font-mono").first();
  await expect(counter).toHaveText(/^\d{1,3}(,\d{3})+$/, { timeout: 5_000 });
  expect(await page.getByTestId("prime-list").evaluate((list) => list.scrollTop)).toBe(0);
});
