import { test, expect } from "@playwright/test";

test("motion Lab plays real frames, preserves controls, and honors reduced motion", async ({
  page,
}) => {
  await page.goto("./lab/?template=business#motion");
  await expect(
    page.getByRole("button", { name: "Motion", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByText(/Advanced animation/).click();
  await expect(
    page.getByLabel("Entrance effect").locator("option"),
  ).toHaveCount(17);
  await page.getByLabel("Entrance effect").selectOption("slide");
  await page.getByLabel("Direction").selectOption("right");
  await page.getByLabel("Duration (ms)").fill("1200");
  await page
    .getByRole("button", { name: "Play entrance", exact: true })
    .click();
  const shell = page
    .frameLocator("iframe.studio-preview-frame")
    .locator('[data-preview-target="headline"]');
  await expect(shell).toHaveAttribute("data-ms-phase", "in");
  const frames = await shell.evaluate(async (element) => {
    const samples: string[] = [];
    for (let i = 0; i < 4; i++) {
      await new Promise(requestAnimationFrame);
      samples.push(getComputedStyle(element).transform);
    }
    return samples;
  });
  expect(new Set(frames).size).toBeGreaterThan(1);
  const animation = page.getByLabel("Animation to preview", { exact: true });
  await animation.selectOption("motionExit");
  const exit = page.getByRole("button", { name: "Play exit", exact: true });
  await exit.click();
  await expect(shell).toHaveAttribute("data-ms-phase", "out");
  await expect(page.getByText("Exit finished.", { exact: true })).toBeVisible();
  await expect(exit).toBeFocused();
  await expect(shell).not.toHaveAttribute("data-ms-exited", "true");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await animation.selectOption("motionEntrance");
  await page
    .getByRole("button", { name: "Play entrance", exact: true })
    .click();
  await expect(
    page.getByText("Reduced motion is on. The preview remains still.", {
      exact: true,
    }),
  ).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > innerWidth,
  );
  expect(overflow).toBe(false);
});

test("motion surfaces retain three distinct depths and all presets remain playable", async ({
  page,
}) => {
  await page.goto("./lab/?template=business#motion");
  await page.getByText(/Advanced animation/).click();
  const frame = page.frameLocator("iframe.studio-preview-frame");
  const shadows = await frame
    .locator("[data-motion-item] .usk-card")
    .evaluateAll((elements) =>
      elements.map((element) => getComputedStyle(element).boxShadow),
    );
  expect(shadows.length).toBeGreaterThanOrEqual(3);
  expect(new Set(shadows).size).toBe(3);
  await page.getByLabel("Duration (ms)").fill("120");
  const presets = await page
    .getByLabel("Entrance effect")
    .locator("option")
    .evaluateAll((options) =>
      options.map((option) => (option as HTMLOptionElement).value),
    );
  expect(presets).toHaveLength(17);
  const animation = page.getByLabel("Animation to preview", { exact: true });
  const headline = frame.locator('[data-preview-target="headline"]');
  for (const preset of presets) {
    for (const phase of ["in", "out"] as const) {
      const entrance = phase === "in";
      await page
        .getByLabel(entrance ? "Entrance effect" : "Exit effect")
        .selectOption(preset);
      await animation.selectOption(entrance ? "motionEntrance" : "motionExit");
      await headline.evaluate((node) => {
        node.removeAttribute("data-test-played-preset");
        node.addEventListener(
          "animationstart",
          () => {
            node.setAttribute(
              "data-test-played-preset",
              node.getAttribute("data-ms-preset") +
                ":" +
                node.getAttribute("data-ms-phase"),
            );
          },
          { once: true },
        );
      });
      await page
        .getByRole("button", {
          name: entrance ? "Play entrance" : "Play exit",
          exact: true,
        })
        .click();
      await expect(headline).toHaveAttribute(
        "data-test-played-preset",
        preset + ":" + phase,
      );
      await expect(
        page.getByText(entrance ? "Entrance finished." : "Exit finished.", {
          exact: true,
        }),
      ).toBeVisible();
    }
  }
  await animation.selectOption("motionStagger");
  await page.getByRole("button", { name: "Play stagger", exact: true }).click();
  await expect(
    page.getByText("Stagger finished.", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Stop and reset", exact: true })
    .click();
  await expect(
    page.getByText("Preview restored.", { exact: true }),
  ).toBeVisible();
  await page.goto("./components/#atlas-motion");
  await expect(
    page.getByRole("tab", { name: "Motion Style CSS", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await page
    .getByRole("button", { name: "Play entrance", exact: true })
    .click();
  await expect(
    page.locator("#motion-guide-preview [data-motion-status]"),
  ).toContainText("finished");
  await page
    .locator("#motion-guide-preview")
    .screenshot({ path: "output/motion-guide-desktop.png" });
});

test("embedded motion guide keeps a clear heading hierarchy and complete specimen", async ({
  page,
}) => {
  await page.goto("./components/#atlas-motion");
  const preview = page.locator("#motion-guide-preview");
  await expect(
    preview.getByRole("heading", {
      level: 3,
      name: "Motion with a clear beginning and end.",
    }),
  ).toBeVisible();
  await expect(preview.getByRole("heading", { level: 4 })).toHaveCount(6);
  await preview.screenshot({ path: "output/motion-guide-compact.png" });
});

test("full four-library fixture is rendered and runs its local motion controller", async ({
  page,
}) => {
  await page.goto("./lab/#integrate");
  const frameElement = page.locator('[data-integration-fixture="all-motion"]');
  await expect(frameElement).toHaveCount(1);
  await frameElement.scrollIntoViewIfNeeded();
  const frame = page.frameLocator('[data-integration-fixture="all-motion"]');
  await frame
    .getByRole("button", { name: "Replay motion", exact: true })
    .click();
  await expect(frame.locator("[data-proof-motion]")).toHaveAttribute(
    "data-ms-phase",
    "in",
  );
  expect(
    await frame
      .locator("[data-proof-motion]")
      .evaluate((element) => element.getAnimations().length),
  ).toBeGreaterThan(0);
  await expect(
    page.locator('[data-integration-fixture="all-canonical"]'),
  ).toHaveCount(1);
});
