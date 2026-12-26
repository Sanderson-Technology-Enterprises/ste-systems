import { expect, test } from "@playwright/test";

test("desktop studio gives the working preview the first screen", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  await expect(page.getByText("Saved locally", { exact: true })).toBeVisible();
  await expect(page.locator("h1:visible")).toHaveCount(1);
  await expect(
    page.getByRole("heading", { name: "Website design studio", exact: true }),
  ).toBeVisible();
  const preview = await page
    .locator('iframe[title="Website design preview"]')
    .boundingBox();
  expect(preview!.y).toBeLessThan(320);
  expect(preview!.width).toBeGreaterThan(900);
  expect(preview!.y + preview!.height).toBeLessThanOrEqual(1000);
  await expect(
    page.getByRole("heading", {
      name: "Install one package or the complete stack.",
    }),
  ).not.toBeVisible();
});

test("desktop editing tabs and file actions fit in a single toolbar row", async ({
  page,
}) => {
  for (const width of [1440, 1360, 1280, 1024]) {
    await test.step(`${width} px viewport`, async () => {
      await page.setViewportSize({ width, height: 960 });
      await page.goto("/lab/?template=business");
      const tabs = page.getByRole("navigation", {
        name: "Configuration groups",
      });
      const files = page.getByRole("group", {
        name: "Design and file actions",
      });
      await expect(tabs.getByRole("button")).toHaveCount(5);
      await expect(files.getByRole("button")).toHaveCount(2);
      const toolbar = page.locator(".inspector-navigation");
      const buttons = await toolbar.getByRole("button").evaluateAll((nodes) =>
        nodes.map((node) => {
          const box = node.getBoundingClientRect();
          return {
            center: box.y + box.height / 2,
            left: box.left,
            right: box.right,
          };
        }),
      );
      expect(buttons).toHaveLength(8);
      expect(
        Math.max(...buttons.map((button) => button.center)) -
          Math.min(...buttons.map((button) => button.center)),
      ).toBeLessThan(2);
      expect(buttons[4].right).toBeLessThan(buttons[5].left);
      expect(buttons.at(-1)!.right).toBeLessThan(width);
      expect(
        await toolbar.evaluate((node) => node.scrollWidth <= node.clientWidth),
      ).toBe(true);
    });
  }
});

test("phone studio shows the sample before scrolling and restores settings focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let releasePreview!: () => void;
  const previewCanLoad = new Promise<void>((resolve) => {
    releasePreview = resolve;
  });
  await page.route("**/studio-preview/", async (route) => {
    await previewCanLoad;
    await route.continue();
  });
  await page.goto("/lab/?template=business", { waitUntil: "domcontentloaded" });
  const iframe = page.locator('iframe[title="Website design preview"]');
  await expect(
    page.getByText("Opening preview…", { exact: true }),
  ).toBeVisible();
  const openingTop = await iframe.evaluate(
    (node) => node.getBoundingClientRect().top,
  );
  releasePreview();
  expect(openingTop).toBeLessThan(360);
  await expect(
    page
      .frameLocator('iframe[title="Website design preview"]')
      .getByRole("heading", { level: 1 }),
  ).toBeVisible();
  await expect(iframe).toBeVisible();
  expect((await iframe.boundingBox())!.y).toBeCloseTo(openingTop, 0);
  const opener = page.getByRole("button", {
    name: "Open settings",
    exact: true,
  });
  await opener.click();
  await page.getByRole("button", { name: "Show preview", exact: true }).click();
  await expect(opener).toBeFocused();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("phone preview selectors fit their labels above the preview actions", async ({
  page,
}) => {
  for (const width of [390, 320]) {
    await test.step(`${width} px viewport`, async () => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/lab/?template=business");
      const sample = page.getByLabel("Sample page", { exact: true });
      const device = page.getByLabel("Device", { exact: true });
      const settings = page.getByRole("button", { name: "Open settings" });
      const fullscreen = page.getByRole("button", {
        name: "Fullscreen preview",
      });
      await expect(device).toBeVisible();
      const [pageBox, deviceBox, settingsBox, fullscreenBox] =
        await Promise.all([
          sample.boundingBox(),
          device.boundingBox(),
          settings.boundingBox(),
          fullscreen.boundingBox(),
        ]);
      expect(Math.abs(pageBox!.y - deviceBox!.y)).toBeLessThan(3);
      expect(settingsBox!.y).toBeGreaterThan(deviceBox!.y + deviceBox!.height);
      expect(Math.abs(settingsBox!.y - fullscreenBox!.y)).toBeLessThan(3);

      await device.selectOption("desktop");
      const textFits = await device.evaluate((element) => {
        const select = element as HTMLSelectElement;
        const style = getComputedStyle(select);
        const context = document.createElement("canvas").getContext("2d")!;
        context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const textWidth = context.measureText(
          select.selectedOptions[0].text,
        ).width;
        const available =
          select.clientWidth -
          parseFloat(style.paddingLeft) -
          parseFloat(style.paddingRight);
        return available >= textWidth;
      });
      expect(textFits).toBe(true);
      const toolbar = page.locator(".studio-toolbar");
      expect(
        await toolbar.evaluate((node) => node.scrollWidth <= node.clientWidth),
      ).toBe(true);
    });
  }
});

test("business hero pairs its content and artwork before full width services", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  const frame = page.frameLocator('iframe[title="Website design preview"]');
  const hero = frame.locator('[data-ly-recipe="split-hero"]');
  await expect(hero).toBeVisible();
  const heading = await hero.getByRole("heading", { level: 1 }).boundingBox();
  const artwork = await hero.locator("aside").boundingBox();
  expect(Math.abs(heading!.y - artwork!.y)).toBeLessThan(140);
  await expect(
    hero.getByRole("heading", { name: "Discover the possibilities" }),
  ).toHaveCount(0);
  const services = frame.getByRole("region", { name: "Our services" });
  await expect(services).toBeVisible();
  expect((await services.boundingBox())!.width).toBeGreaterThan(
    (await hero.boundingBox())!.width * 0.9,
  );
});

test("style discovery opens readable rendered choices and returns focus", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  await page
    .getByRole("button", { name: "Style and colors", exact: true })
    .click();
  const browse = page.getByRole("button", {
    name: "Browse all 20 styles",
    exact: true,
  });
  await browse.click();
  const gallery = page.getByRole("dialog", { name: "Choose a visual style" });
  await expect(gallery).toBeVisible();
  await expect(
    gallery
      .getByRole("button", { name: "Close dialog", exact: true })
      .locator("usk-icon")
      .locator("svg"),
  ).toBeVisible();
  await expect(gallery.locator("iframe")).toHaveCount(20);
  expect(
    (await gallery.locator("iframe").first().boundingBox())!.width,
  ).toBeGreaterThan(200);
  await gallery
    .getByRole("button", { name: "Use Art Deco visual style" })
    .click();
  await expect(gallery).not.toBeVisible();
  await expect(page.getByLabel("Visual style", { exact: true })).toHaveValue(
    "art-deco",
  );
  await expect(browse).toBeFocused();
});

test("comparison gives both saved alternatives a visible preview", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await page
    .getByRole("button", { name: "Save as option A", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Save as option B", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Compare options", exact: true })
    .click();
  for (const option of ["A", "B"]) {
    const frame = page.locator(`iframe[title="Option ${option} preview"]`);
    await expect(frame).toBeInViewport({ ratio: 0.75 });
  }
  await page.getByRole("button", { name: "Use option A", exact: true }).click();
  await expect(page.locator('iframe[title="Option A preview"]')).toHaveCount(0);
  await expect(
    page.locator('iframe[title="Website design preview"]'),
  ).toBeInViewport({ ratio: 0.75 });
});

test("device choices keep their actual viewport when wider than the editor pane", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  for (const [device, width] of [
    ["Desktop", 1280],
    ["Tablet", 768],
    ["Phone", 390],
  ] as const) {
    await page
      .getByRole("button", { name: `${device} preview`, exact: true })
      .click();
    await expect
      .poll(async () => preview.locator("body").evaluate(() => innerWidth))
      .toBe(width);
  }
});

test("legacy reference links open their retained content", async ({ page }) => {
  await page.goto("/lab/#install");
  await expect(
    page.getByRole("heading", {
      name: "Install one package or the complete stack.",
    }),
  ).toBeVisible();
  await page.goto("about:blank");
  await page.goto("/lab/#integrate");
  await expect(
    page.getByText("Package integration proofs", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".studio-reference")).toHaveAttribute("open", "");
  await expect(page.locator("#top")).toHaveCount(1);
  await expect(page.locator("#workbench")).toHaveCount(1);
});
