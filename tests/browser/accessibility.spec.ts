import AxeBuilder from "@axe-core/playwright";
import { expect, test, type TestInfo } from "@playwright/test";
import { showAdvancedExamples } from "./workbench-helpers";

type AxeResults = Awaited<ReturnType<AxeBuilder["analyze"]>>;

async function expectNoAxeViolations(
  results: AxeResults,
  testInfo: TestInfo,
  attachmentName: string,
) {
  await testInfo.attach(attachmentName, {
    body: JSON.stringify(results.violations, null, 2),
    contentType: "application/json",
  });
  expect(results.violations).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.goto("./lab/");
});

test("axe finds no violations on the focused homepage", async ({
  page,
}, testInfo) => {
  await page.goto("./");
  const results = await new AxeBuilder({ page }).analyze();
  await expectNoAxeViolations(results, testInfo, "axe-homepage.json");

  /** Light mode uses the same starter actions with its own theme colors. */
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./?site-mode=light");
  await expect(page.locator(".home-experience")).toHaveAttribute(
    "data-mode",
    "light",
  );
  const lightGalleryResults = await new AxeBuilder({ page })
    .include(".website-template-gallery")
    .withRules(["color-contrast"])
    .analyze();
  await expectNoAxeViolations(
    lightGalleryResults,
    testInfo,
    "axe-homepage-light-gallery.json",
  );
});

test(
  "axe finds no violations across the complete default experience",
  { tag: "@cross-engine" },
  async ({ page }, testInfo) => {
    await showAdvancedExamples(page);
    await showAdvancedExamples(page, "Package integration proofs");
    await page
      .locator(
        "#ui-native details, #interactions details, #integrate details, #install details",
      )
      .evaluateAll((details) => {
        for (const detail of details)
          (detail as HTMLDetailsElement).open = true;
      });
    /** Lazy fixture documents must finish navigating before Axe traverses frames. */
    const fixtures = page.locator("[data-integration-fixture]");
    await expect(fixtures).toHaveCount(9);
    for (const iframe of await fixtures.all()) {
      await iframe.scrollIntoViewIfNeeded();
      const frame = await (await iframe.elementHandle())?.contentFrame();
      if (!frame) throw new Error("Integration fixture has no document frame.");
      await expect(frame.locator("[data-fixture-root]")).toHaveCount(1);
      await frame.waitForLoadState("load");
    }
    await expect(
      page.locator('[data-specimen="ui-paint-signature"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-interaction-state="aria-pressed"]'),
    ).toBeVisible();
    await expect(page.locator("#integrate")).toBeVisible();
    await expect(page.locator("#install")).toBeVisible();
    await expect(page.locator("#libraries")).toBeVisible();
    await page.getByRole("button", { name: "Open lab sections" }).click();
    const results = await new AxeBuilder({ page }).analyze();
    await expectNoAxeViolations(
      results,
      testInfo,
      "axe-default-experience.json",
    );
  },
);

test(
  "axe finds no violations in extreme configuration and modal states",
  {
    tag: "@cross-engine",
  },
  async ({ page }, testInfo) => {
    await page.goto(
      "./lab/?layout=split-screen&ui=maximalist&theme=cyber-lime&mode=contrast",
    );
    await showAdvancedExamples(page);
    await page
      .locator("#ui-native details, #interactions details")
      .evaluateAll((details) => {
        for (const detail of details)
          (detail as HTMLDetailsElement).open = true;
      });
    await page.getByRole("button", { name: "Validate native field" }).click();
    const selectedRadio = page
      .getByRole("radiogroup", { name: "Persistent collision state" })
      .getByRole("radio", { name: "Selected" });
    /** Activate native controls from the keyboard so sticky chrome cannot intercept them. */
    await selectedRadio.scrollIntoViewIfNeeded();
    await selectedRadio.focus();
    await selectedRadio.press("Space");
    await expect(selectedRadio).toBeChecked();
    const busyCheckbox = page.getByRole("checkbox", { name: "Busy" });
    /** Exercise the second native control through the same keyboard path. */
    await busyCheckbox.scrollIntoViewIfNeeded();
    await busyCheckbox.focus();
    await busyCheckbox.press("Space");
    await expect(busyCheckbox).toBeChecked();

    const extremeResults = await new AxeBuilder({ page })
      .include("#ui-native")
      .include("#interactions")
      .analyze();
    await expectNoAxeViolations(
      extremeResults,
      testInfo,
      "axe-extreme-labs.json",
    );

    await page.getByRole("button", { name: "Open native dialog" }).click();
    const dialog = page.getByRole("dialog", { name: "Native dialog specimen" });
    await expect(dialog).toBeVisible();
    const dialogResults = await new AxeBuilder({ page })
      .include("dialog[open]")
      .analyze();
    await expectNoAxeViolations(
      dialogResults,
      testInfo,
      "axe-native-dialog.json",
    );
  },
);

test("axe finds no violations in all five library guides", async ({
  page,
}, testInfo) => {
  await page.goto("./components/");
  for (const name of [
    "Layout Style CSS",
    "UI Style Kit CSS",
    "Interactive Surface CSS",
    "Motion Style CSS",
    "STE USK React",
  ]) {
    await page.getByRole("tab", { name, exact: true }).click();
    const results = await new AxeBuilder({ page }).analyze();
    await expectNoAxeViolations(
      results,
      testInfo,
      `axe-guide-${name.replaceAll(" ", "-")}.json`,
    );
  }
});
