import { expect, test } from "@playwright/test";

test("homepage presents a concise developer portal", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("./");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Plan the look and feel of your STE website.",
    }),
  ).toBeVisible();
  await expect(page.locator(".brand-banner")).toHaveCount(0);
  await expect(page.locator(".configuration-console")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Open lab" })).toHaveAttribute(
    "href",
    "/ste-systems/lab/",
  );
  await expect(
    page.getByRole("heading", {
      name: "Use one layer or compose all four.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Install the complete stack." }),
  ).toBeVisible();
});

test("lab route retains the complete configurable experience", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("./lab/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Website design studio" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Start with Marketing site", exact: true })
    .click();
  await expect(
    page
      .frameLocator('iframe[title="Website design preview"]')
      .locator('[data-template="business"]'),
  ).toBeVisible();
  await expect(page.locator("[data-inspector-panel]")).toBeVisible();
  await expect(page.locator("#lab-configuration-panel")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Collapse settings panel", exact: true })
    .click();
  await expect(page.locator("[data-inspector-panel]")).toBeHidden();
  const menu = page.getByRole("button", { name: "Open lab sections" });
  await menu.click();
  await expect(
    page
      .getByRole("navigation", { name: "Primary navigation" })
      .getByRole("link", { name: "Guides", exact: true }),
  ).toBeVisible();
});

test("lab configuration controls remain available while the page scrolls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("./lab/");
  await page
    .locator("[data-workbench-preview] [data-motion-item]")
    .last()
    .scrollIntoViewIfNeeded();
  const toggle = page.getByRole("button", {
    name: "Collapse settings panel",
    exact: true,
  });
  const box = (await toggle.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeLessThan(900);
  await page
    .getByLabel("Color scheme", { exact: true })
    .selectOption("ocean-steel");
  await expect(page.locator("[data-workbench-preview]")).toHaveAttribute(
    "data-theme",
    "ocean-steel",
  );
});

test("component route exposes fixed library guides", async ({ page }) => {
  await page.goto(
    "./components/?layout=editorial&ui=cyberpunk&theme=ocean-steel&mode=light",
  );

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: /Components & library guides/i,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("tab", { name: "STE USK React", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".configuration-console")).toHaveCount(0);
  await expect(page.locator(".atlas-experience")).toHaveAttribute(
    "data-theme",
    "midnight-gold",
  );
  await expect(page.getByRole("tabpanel")).toBeVisible();
});

test("homepage and lab remain collision-free across the responsive matrix", async ({
  page,
}) => {
  const viewports = [
    { width: 305, height: 568 },
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1248, height: 800 },
    { width: 1249, height: 800 },
    { width: 1366, height: 768 },
    { width: 1440, height: 1000 },
  ];
  const runtimeErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") runtimeErrors.push(message.text());
  });
  page.on("pageerror", (error) => runtimeErrors.push(error.message));

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);

    for (const route of ["./", "./lab/", "./components/"]) {
      await page.goto(route);
      await expect(
        page.locator(route === "./components/" ? "h1#atlas-title" : "h1"),
      ).toHaveCount(1);
      const mainContent = page.locator("main#main-content");
      await expect(mainContent).toHaveCount(1);
      const skipLink = page.getByRole("link", { name: "Skip to main content" });
      await skipLink.focus();
      await expect(skipLink).toBeFocused();
      await skipLink.press("Enter");
      await expect(mainContent).toBeFocused();

      const menu = page.getByRole("button", {
        name: /Open menu|Open lab sections|Open atlas sections/,
      });
      if (await menu.isVisible()) {
        await menu.click();
        await expect(page.locator(".navigation-toggle")).toHaveAttribute(
          "aria-expanded",
          "true",
        );
      }

      await page.evaluate(() => document.fonts.ready);

      const headerHealth = await page
        .locator(".site-header")
        .evaluate((header) => {
          const brand = header.querySelector<HTMLElement>(".brand");
          const navigation =
            header.querySelector<HTMLElement>(".site-navigation");
          const visibleLabels = Array.from(
            header.querySelectorAll<HTMLElement>(
              ".brand-copy, .navigation-toggle, .navigation-link, .navigation-actions .site-action",
            ),
          ).filter((label) => label.getClientRects().length > 0);
          const overflowingLabels = visibleLabels
            .map((label) => ({
              label:
                label.getAttribute("aria-label") ??
                label.textContent?.trim() ??
                "unlabeled header control",
              overflow: label.scrollWidth - label.clientWidth,
            }))
            // Integer DOM metrics can differ by one CSS pixel after font and
            // device-pixel rounding without producing visible clipping.
            .filter(({ overflow }) => overflow > 1);

          return {
            brandClearsNavigation:
              brand !== null && navigation !== null
                ? brand.getBoundingClientRect().right <=
                  navigation.getBoundingClientRect().left
                : false,
            labelsFit: overflowingLabels.length === 0,
            noHorizontalOverflow:
              document.documentElement.scrollWidth <=
              document.documentElement.clientWidth,
            overflowingLabels,
          };
        });

      expect(
        headerHealth,
        `${route} at ${viewport.width}x${viewport.height}`,
      ).toEqual({
        brandClearsNavigation: true,
        labelsFit: true,
        noHorizontalOverflow: true,
        overflowingLabels: [],
      });

      if (route === "./lab/" && viewport.width === 768) {
        const labHeroColumnCount = await page
          .locator(".workbench-introduction")
          .evaluate(
            (hero) =>
              getComputedStyle(hero)
                .gridTemplateColumns.split(/\s+/)
                .filter(Boolean).length,
          );
        expect(labHeroColumnCount).toBe(1);
      }
    }
  }

  expect(runtimeErrors).toEqual([]);
});

test("legacy shared configurations redirect to the lab", async ({ page }) => {
  await page.goto("./?layout=split-screen&ui=cyberpunk#workbench");

  await expect(page).toHaveURL(
    /\/ste-systems\/lab\/\?layout=split-screen&ui=cyberpunk&theme=midnight-gold&mode=dark#workbench$/,
  );
  await expect(page.locator("[data-workbench-preview]")).toHaveAttribute(
    "data-ly-layout",
    "split-screen",
  );
});
