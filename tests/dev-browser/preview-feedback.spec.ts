import { expect, test } from "@playwright/test";
import { STUDIO_COLOR_ROLES } from "../../app/lib/studio-controls";

test("playback stays above the sample and follows the focused timing field", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/lab/?template=business");
  await page.getByRole("button", { name: "Motion", exact: true }).click();
  await page.getByText("Advanced animation", { exact: true }).click();
  const interval = page.getByRole("spinbutton", {
    name: "Stagger interval (ms)",
  });
  await interval.click();
  await interval.fill("120");
  await interval.press("Enter");
  await expect(interval).toBeFocused();
  await expect(
    page.getByRole("group", { name: "Last edit", exact: true }),
  ).toContainText("Stagger interval changed from 35 ms to 120 ms.");

  const playback = page.getByRole("group", { name: "Preview playback" });
  await expect(playback.getByLabel("Animation to preview")).toHaveValue(
    "motionStagger",
  );
  const play = playback.getByRole("button", {
    name: "Play stagger",
    exact: true,
  });
  await expect(play).toBeInViewport();
  const sample = page.locator('iframe[title="Website design preview"]');
  const [barBox, sampleBox] = await Promise.all([
    playback.boundingBox(),
    sample.boundingBox(),
  ]);
  expect(barBox!.y + barBox!.height).toBeLessThan(sampleBox!.y);

  const items = page
    .frameLocator('iframe[title="Website design preview"]')
    .getByRole("region", { name: "Service cards" })
    .locator("[data-motion-item]");
  await items.first().evaluate((node) =>
    node.addEventListener(
      "animationstart",
      () => {
        node.setAttribute("data-test-stagger-played", "");
      },
      { once: true },
    ),
  );
  await play.click();
  await expect(items.first()).toHaveAttribute("data-test-stagger-played", "");
  await expect(
    page.getByText("Stagger finished.", { exact: true }),
  ).toBeVisible();
  await expect(play).toBeFocused();
});

test("phone expanded Stagger shows the whole live collection and returns to timing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/lab/?template=business");
  await page
    .getByRole("button", { name: "Open settings", exact: true })
    .click();
  await page
    .getByLabel("Settings section", { exact: true })
    .selectOption("Motion");
  await page.getByText("Advanced animation", { exact: true }).click();
  const interval = page.getByLabel("Stagger interval (ms)", { exact: true });
  await interval.fill("120");
  await interval.press("Enter");
  await expect(interval).toBeFocused();

  const preview = page.frameLocator('iframe[title="Website design preview"]');
  const items = preview
    .getByRole("region", { name: "Service cards", exact: true })
    .locator("[data-motion-item]");
  await expect(items).toHaveCount(3);
  const regularHeight = await preview
    .locator("body")
    .evaluate(() => innerHeight);
  await items.first().evaluate((node) => {
    node.ownerDocument.body.dataset.testSameSample = "true";
    node.addEventListener(
      "animationstart",
      () => node.setAttribute("data-test-expanded-motion", ""),
      { once: true },
    );
  });

  await page
    .getByRole("button", { name: "Play larger preview", exact: true })
    .click({ timeout: 5000 });
  const expanded = page.getByRole("region", {
    name: "Expanded playback",
    exact: true,
  });
  await expect(expanded).toBeVisible();
  await expect(items.first()).toHaveAttribute("data-test-expanded-motion", "");
  await expect(
    page.getByText("Stagger finished.", { exact: true }),
  ).toBeVisible();
  await expect
    .poll(() => preview.locator("body").evaluate(() => innerHeight))
    .toBeGreaterThan(regularHeight * 2);
  await expect
    .poll(() =>
      items.evaluateAll((nodes) =>
        nodes.every((node) => {
          const rect = node.getBoundingClientRect();
          return (
            rect.top >= 0 &&
            rect.bottom <= innerHeight &&
            rect.left >= 0 &&
            rect.right <= innerWidth
          );
        }),
      ),
    )
    .toBe(true);

  await expanded
    .getByRole("button", { name: "Back to settings", exact: true })
    .click();
  await expect(expanded).toHaveCount(0);
  await expect(interval).toBeFocused();
  await expect(interval).toHaveValue("120");
  await expect(preview.locator("body")).toHaveAttribute(
    "data-test-same-sample",
    "true",
  );
  await expect
    .poll(() => preview.locator("body").evaluate(() => innerHeight))
    .toBe(regularHeight);

  await page.getByRole("button", { name: "Show preview", exact: true }).click();
  await expect(interval).not.toBeVisible();
  const larger = page.getByRole("button", {
    name: "Play larger preview",
    exact: true,
  });
  await larger.click();
  await expect(expanded).toBeVisible();
  await expect
    .poll(() => preview.locator("body").evaluate(() => innerHeight))
    .toBeGreaterThan(550);
  await expanded
    .getByRole("button", { name: "Back to settings", exact: true })
    .click();
  await expect(larger).toBeFocused();
});

test("the last edit compares actual layouts without changing the saved design", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  await page.getByRole("button", { name: "Page layout", exact: true }).click();
  const spacing = page.getByLabel("Spacing", { exact: true });
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  const layout = preview.locator('[data-preview-target="layout"]');
  const gap = () =>
    layout.evaluate((node) => parseFloat(getComputedStyle(node).rowGap));
  const comparison = page.getByRole("group", {
    name: "Last edit",
    exact: true,
  });
  const stored = () =>
    page.evaluate(() => localStorage.getItem("ste-systems:design-plan:v1"));
  await expect(comparison).toHaveCount(0);
  const comfortable = await gap();

  await spacing.selectOption("spacious");
  await expect(comparison).toContainText(
    "Spacing changed from Comfortable to Spacious.",
  );
  await expect.poll(gap).toBeGreaterThan(comfortable);
  const spacious = await gap();
  const saved = await stored();
  expect(JSON.parse(saved!).design.configuration.density).toBe("spacious");
  const before = comparison.getByRole("button", {
    name: "Before",
    exact: true,
  });
  const after = comparison.getByRole("button", { name: "After", exact: true });
  await expect(after).toHaveAttribute("aria-pressed", "true");
  await before.click();
  await expect(before).toBeFocused();
  await expect(before).toHaveAttribute("aria-pressed", "true");
  await expect.poll(gap).toBe(comfortable);
  await expect(layout).toHaveAttribute("data-preview-highlight", "");
  await expect(spacing).toHaveValue("spacious");
  expect(await stored()).toBe(saved);
  await after.click();
  await expect.poll(gap).toBe(spacious);
  expect(await stored()).toBe(saved);

  await before.click();
  await spacing.selectOption("compact");
  await expect(comparison).toContainText(
    "Spacing changed from Spacious to Compact.",
  );
  await expect(after).toHaveAttribute("aria-pressed", "true");
  await expect.poll(gap).toBeLessThan(comfortable);
  await before.click();
  await expect.poll(gap).toBe(spacious);
});

test("reverting the last visual edit keeps later project and palette details", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  const action = preview.locator('[data-preview-target="action"]');
  const initialColor = await action.evaluate(
    (node) => getComputedStyle(node).backgroundColor,
  );
  await page
    .getByRole("button", { name: "Style and colors", exact: true })
    .click();
  await page
    .getByLabel("Primary action color", { exact: true })
    .fill("#113355");
  await expect(action).toHaveCSS("background-color", "rgb(17, 51, 85)");
  await page
    .getByRole("button", { name: "Save and export", exact: true })
    .click();
  await page
    .getByLabel("Palette name", { exact: true })
    .fill("Reviewed colors");
  await page
    .getByLabel("Website purpose", { exact: true })
    .fill("Explain the available services");

  const comparison = page.getByRole("group", {
    name: "Last edit",
    exact: true,
  });
  await comparison.getByRole("button", { name: "Before", exact: true }).click();
  await expect(action).toHaveCSS("background-color", initialColor);
  await comparison
    .getByRole("button", { name: "Revert this edit", exact: true })
    .click();
  await expect(comparison).toHaveCount(0);
  await expect(page.getByLabel("Sample page", { exact: true })).toBeFocused();
  await expect(page.getByLabel("Palette name", { exact: true })).toHaveValue(
    "Reviewed colors",
  );
  await expect(page.getByLabel("Website purpose", { exact: true })).toHaveValue(
    "Explain the available services",
  );
  await expect(action).toHaveCSS("background-color", initialColor);
  await page.reload();
  await expect(action).toHaveCSS("background-color", initialColor);
});

test("visual edit history undoes and redoes committed changes without losing project details", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  const headline = preview.getByRole("heading", { level: 1 });
  const action = preview.locator('[data-preview-target="action"]');
  await expect(headline).not.toBeEmpty();
  const initialHeadline = await headline.innerText();
  const initialAction = await action.innerText();
  const headlineField = page.getByLabel("Headline", { exact: true });
  const actionField = page.getByLabel("Main action", { exact: true });
  await headlineField.fill("One clear direction");
  await headlineField.press("Enter");
  await actionField.fill("See our services");
  await actionField.press("Enter");
  await headlineField.fill("A different direction");
  await headlineField.press("Enter");
  await expect(headline).toHaveText("A different direction");
  await expect(action).toHaveText("See our services");

  await page
    .getByRole("button", { name: "Save and export", exact: true })
    .click();
  const purpose = page.getByLabel("Website purpose", { exact: true });
  await purpose.fill("Help customers find the right service");
  const history = page.getByRole("group", {
    name: "Visual edit history",
    exact: true,
  });
  await expect(history).toBeVisible();
  const undo = history.getByRole("button", {
    name: "Undo visual edit",
    exact: true,
  });
  const redo = history.getByRole("button", {
    name: "Redo visual edit",
    exact: true,
  });
  await undo.click();
  await expect(headline).toHaveText("One clear direction");
  await expect(action).toHaveText("See our services");
  await undo.click();
  await expect(action).toHaveText(initialAction);
  await undo.click();
  await expect(headline).toHaveText(initialHeadline);
  await expect(undo).toBeDisabled();
  await expect(undo).toBeFocused();
  await expect(purpose).toHaveValue("Help customers find the right service");

  await redo.click();
  await expect(headline).toHaveText("One clear direction");
  await redo.click();
  await expect(action).toHaveText("See our services");

  await page.getByRole("button", { name: "Content", exact: true }).click();
  await actionField.fill("Talk to us");
  await actionField.press("Enter");
  await expect(action).toHaveText("Talk to us");
  await expect(redo).toBeDisabled();
  await history.getByText("Recent edits", { exact: true }).click();
  await expect(history.getByRole("listitem")).toHaveCount(3);
  await page.reload();
  await expect(headline).toHaveText("One clear direction");
  await expect(action).toHaveText("Talk to us");
  await expect(history).toHaveCount(0);
});

test("headline comparison starts when typing is committed and keeps the saved headline", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  await page.getByRole("button", { name: "Content", exact: true }).click();
  const input = page.getByLabel("Headline", { exact: true });
  const heading = page
    .frameLocator('iframe[title="Website design preview"]')
    .getByRole("heading", { level: 1 });
  const initial = await heading.textContent();
  const comparison = page.getByRole("group", {
    name: "Last edit",
    exact: true,
  });
  await input.fill("A better");
  await input.fill("A better way to build");
  await expect(heading).toHaveText("A better way to build");
  await expect(comparison).toHaveCount(0);
  await input.press("Enter");
  await expect(input).toBeFocused();
  await expect(comparison).toContainText("Page headline updated.");
  await comparison.getByRole("button", { name: "Before", exact: true }).click();
  await expect(heading).toHaveText(initial!);
  await page.reload();
  await expect(heading).toHaveText("A better way to build");
  await expect(comparison).toHaveCount(0);
});

test("a structural edit compares the same newsletter page on both sides", async ({
  page,
}) => {
  await page.goto("/lab/?template=newsletter");
  await page.getByRole("button", { name: "Page layout", exact: true }).click();
  await page.getByText("Advanced layout geometry", { exact: true }).click();
  const primitive = page.getByLabel("Primitive", { exact: true });
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  const landing = preview.getByRole("heading", {
    name: "A little perspective, delivered.",
  });
  const archive = preview.getByRole("region", {
    name: "Issue archive",
    exact: true,
  });
  const comparison = page.getByRole("group", {
    name: "Last edit",
    exact: true,
  });
  await primitive.selectOption("footer");
  await expect(
    preview.locator('footer[data-template-primitive="footer"]'),
  ).toHaveAttribute("data-preview-highlight", "");
  await expect(landing).toBeVisible();
  await comparison.getByRole("button", { name: "Before", exact: true }).click();
  await expect(
    preview.locator('footer[data-template-primitive="footer"]'),
  ).toHaveCount(0);
  await expect(landing).toBeVisible();
  await expect(archive).toHaveCount(0);

  await primitive.selectOption("grid");
  await expect(archive).toBeVisible();
  await comparison.getByRole("button", { name: "Before", exact: true }).click();
  await expect(
    preview.locator('footer[data-template-primitive="footer"]'),
  ).toBeVisible();
  await expect(archive).toBeVisible();
  await expect(landing).toHaveCount(0);
});

test("motion settings reveal the sample and replay the selected entrance", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/lab/?template=business");
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  await expect(preview.getByRole("heading", { level: 1 })).toBeVisible();

  await page.getByRole("button", { name: "Motion", exact: true }).click();
  await page.getByText("Advanced animation", { exact: true }).click();
  const effect = page.getByLabel("Entrance effect", { exact: true });
  await effect.focus();
  await effect.selectOption("slide");

  const highlighted = preview.locator("[data-preview-highlight]");
  const target = highlighted.and(
    preview.locator('[data-preview-target="headline"]'),
  );
  await expect(target).toBeInViewport();
  await expect(effect).toBeFocused();

  await target.evaluate((node) => {
    node.addEventListener(
      "animationstart",
      (event) => {
        if (event instanceof AnimationEvent)
          node.setAttribute("data-test-animation", event.animationName);
      },
      { once: true },
    );
  });
  await page
    .getByRole("button", { name: "Play entrance", exact: true })
    .click();
  await expect(target).toHaveAttribute("data-test-animation", "ms-slide-in");
  await expect(
    page.getByText("Entrance finished.", { exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Replay", exact: true }).click();
  await page
    .getByRole("button", { name: "Stop and reset", exact: true })
    .click();
  await expect(target).toBeVisible();
  await expect(target).not.toHaveAttribute("data-ms-exited", "true");
});

test("the motion editor shows when direction applies and plays the chosen timing", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/lab/?template=business");
  await page.getByRole("button", { name: "Motion", exact: true }).click();
  await page.getByText("Advanced animation", { exact: true }).click();
  const direction = page.getByLabel("Direction", { exact: true });
  await expect(direction).toBeDisabled();
  await page
    .getByRole("button", { name: "Use Slide entrance", exact: true })
    .click();
  await direction.selectOption("right");
  await page.getByLabel("Easing", { exact: true }).selectOption("linear");
  await page.getByLabel("Duration (ms)", { exact: true }).fill("800");
  await page.getByLabel("Delay (ms)", { exact: true }).fill("150");
  const target = page
    .frameLocator('iframe[title="Website design preview"]')
    .locator('[data-preview-target="headline"]');
  await target.evaluate((node) => {
    node.addEventListener(
      "ms:start",
      () => {
        const style = getComputedStyle(node);
        node.setAttribute(
          "data-test-motion-settings",
          [
            node.getAttribute("data-ms-direction"),
            style.animationDuration,
            style.animationDelay,
            style.animationTimingFunction,
          ].join(","),
        );
      },
      { once: true },
    );
  });
  await page
    .getByRole("button", { name: "Play entrance", exact: true })
    .click();
  await expect(target).toHaveAttribute(
    "data-test-motion-settings",
    "right,0.8s,0.15s,linear",
  );
  await expect(
    page.getByText("Entrance finished.", { exact: true }),
  ).toBeVisible();
});

test("the transition demo restores the design and the newest edit supersedes playback", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/lab/?template=business");
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  const root = preview.locator("[data-scenario-root]");
  await expect(root).toHaveAttribute("data-mode", "light");
  await page.getByRole("button", { name: "Motion", exact: true }).click();
  await page.getByText("Advanced animation", { exact: true }).click();
  const duration = page.getByLabel("Duration (ms)", { exact: true });
  await duration.fill("900");
  await duration.press("Enter");
  const storedDesign = () =>
    page.evaluate(() => localStorage.getItem("ste-systems:design-plan:v1"));
  await expect
    .poll(
      async () =>
        JSON.parse((await storedDesign()) ?? "{}").design?.motion?.duration,
    )
    .toBe(900);
  const before = await storedDesign();
  const sample = preview.locator("[data-preview-motion]");
  await sample.evaluate((node) => {
    node.addEventListener(
      "animationstart",
      () => node.setAttribute("data-test-change-motion", ""),
      { once: true },
    );
  });
  const animation = page.getByLabel("Animation to preview", { exact: true });
  await animation.selectOption("motionChange");
  await page
    .getByRole("button", { name: "Test design-change transition", exact: true })
    .click();
  await expect(root).toHaveAttribute("data-mode", "dark");
  await expect(sample).toHaveAttribute("data-test-change-motion", "");
  await expect(
    page.getByText("Design-change transition finished.", { exact: true }),
  ).toBeVisible();
  await expect(root).toHaveAttribute("data-mode", "light");
  expect(await storedDesign()).toBe(before);

  await animation.selectOption("motionExit");
  await page.getByRole("button", { name: "Play exit", exact: true }).click();
  const headline = preview.locator('[data-preview-target="headline"]');
  await expect(headline).toHaveAttribute("data-ms-phase", "out");
  await page
    .getByRole("button", { name: "Style and colors", exact: true })
    .click();
  await page.getByLabel("Display mode", { exact: true }).selectOption("dark");
  await expect(root).toHaveAttribute("data-mode", "dark");
  await expect(root).toHaveAttribute("data-preview-highlight", "");
  await expect(headline).not.toHaveAttribute("data-ms-exited", "true");
  await expect(
    page.getByText("Showing Display mode.", { exact: true }),
  ).toBeVisible();
});

test("automatic design motion is opt-in and stagger changes actual start delays", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/lab/?template=business");
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  const shell = preview.locator("[data-preview-motion]");
  await shell.evaluate((node) => {
    node.addEventListener("ms:start", () =>
      node.setAttribute("data-test-auto-played", ""),
    );
  });
  await page
    .getByRole("button", { name: "Style and colors", exact: true })
    .click();
  const mode = page.getByLabel("Display mode", { exact: true });
  await mode.selectOption("dark");
  const root = preview.locator("[data-scenario-root]");
  await expect(root).toHaveAttribute("data-mode", "dark");
  await expect(root).toHaveAttribute("data-preview-highlight", "");
  await expect(shell).not.toHaveAttribute("data-test-auto-played", "");

  await page.getByRole("button", { name: "Motion", exact: true }).click();
  await page.getByText("Advanced animation", { exact: true }).click();
  await page.getByText("Animate design changes", { exact: true }).click();
  await expect(
    page.getByLabel("Animate design changes", { exact: true }),
  ).toBeChecked();
  await expect(
    page.getByText("Showing Design-change transition.", { exact: true }),
  ).toBeVisible();
  await shell.evaluate((node) => node.removeAttribute("data-test-auto-played"));
  await page
    .getByRole("button", { name: "Style and colors", exact: true })
    .click();
  await mode.focus();
  await mode.selectOption("light");
  await expect(root).toHaveAttribute("data-mode", "light");
  await expect(shell).toHaveAttribute("data-test-auto-played", "");
  await expect(mode).toBeFocused();

  await page.getByRole("button", { name: "Motion", exact: true }).click();
  await page.getByText("Advanced animation", { exact: true }).click();
  await page.getByLabel("Delay (ms)", { exact: true }).fill("75");
  const interval = page.getByLabel("Stagger interval (ms)", { exact: true });
  const items = preview
    .getByRole("region", { name: "Service cards" })
    .locator("[data-motion-item]");
  await expect(items).toHaveCount(3);
  await items.evaluateAll((nodes) =>
    nodes.forEach((node) => {
      node.addEventListener("ms:start", () =>
        node.setAttribute(
          "data-test-stagger-delay",
          getComputedStyle(node).animationDelay,
        ),
      );
    }),
  );
  for (const [milliseconds, delays] of [
    ["125", ["0.075s", "0.2s", "0.325s"]],
    ["200", ["0.075s", "0.275s", "0.475s"]],
  ] as const) {
    await interval.fill(milliseconds);
    await page
      .getByRole("button", { name: "Play stagger", exact: true })
      .click();
    await expect
      .poll(() =>
        items.evaluateAll((nodes) =>
          nodes.map((node) => node.getAttribute("data-test-stagger-delay")),
        ),
      )
      .toEqual(delays);
    await expect(
      page.getByText("Stagger finished.", { exact: true }),
    ).toBeVisible();
  }
});

test("the active template's collection visibly responds to layout primitives", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  const section = preview.getByRole("region", { name: "Our services" });
  const cards = section.getByRole("heading", { level: 3 });
  await expect(cards).toHaveCount(3);
  const positions = () =>
    cards.evaluateAll((nodes) =>
      nodes.map((node) => {
        const { x, y, width } = node.getBoundingClientRect();
        return { x, y, width };
      }),
    );
  const before = await positions();
  await page.getByRole("button", { name: "Page layout", exact: true }).click();
  await page.getByText("Advanced layout geometry", { exact: true }).click();
  await page.getByLabel("Primitive", { exact: true }).selectOption("stack");
  await expect(
    preview.locator(
      '[data-preview-target="primitive"][data-preview-highlight]',
    ),
  ).toBeInViewport();
  await expect.poll(positions).not.toEqual(before);
  await expect(cards).toHaveCount(3);
});

test("spacing and layout personality change real template geometry", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/lab/?template=business");
  await page.getByRole("button", { name: "Page layout", exact: true }).click();
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  const recipe = preview.locator('[data-preview-target="layout"]');
  const gap = () =>
    recipe.evaluate((node) => parseFloat(getComputedStyle(node).rowGap));
  const spacing = page.getByLabel("Spacing", { exact: true });
  await spacing.selectOption("compact");
  await expect(recipe).toHaveAttribute("data-preview-highlight", "");
  const compact = await gap();
  await spacing.selectOption("normal");
  await expect.poll(gap).toBeGreaterThan(compact);
  const normal = await gap();
  await spacing.selectOption("spacious");
  await expect.poll(gap).toBeGreaterThan(normal);

  await page.getByText("Advanced layout geometry", { exact: true }).click();
  const columns = () =>
    recipe.evaluate((node) => getComputedStyle(node).gridTemplateColumns);
  const original = await columns();
  await page
    .getByLabel("Layout personality", { exact: true })
    .selectOption("bauhaus");
  await expect.poll(columns).not.toBe(original);
});

test("the width comparison shows separate content measures above desktop size", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 960 });
  await page.goto("/lab/?template=business");
  await page.getByRole("button", { name: "Page layout", exact: true }).click();
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  await page
    .getByRole("button", { name: "View wide sample", exact: true })
    .click();
  await expect
    .poll(() => preview.locator("body").evaluate(() => innerWidth))
    .toBe(2048);
  const measure = preview.locator('[data-preview-target="wrapper"]');
  const width = () =>
    measure.evaluate((node) => node.getBoundingClientRect().width);
  const select = page.getByLabel("Content width", { exact: true });
  const widths: number[] = [];
  for (const value of [
    "prose",
    "compact",
    "content",
    "workspace",
    "wide",
    "full",
  ]) {
    await select.selectOption(value);
    await expect(measure).toHaveClass(new RegExp("ly-wrapper--" + value));
    widths.push(await width());
  }
  expect(new Set(widths).size).toBe(6);
  const full = await width();
  await select.selectOption("breakout");
  await expect(measure).toHaveCSS("display", "grid");
  expect(await width()).toBe(full);
  await page
    .getByRole("button", { name: "Return to selected device", exact: true })
    .click();
  await expect
    .poll(() => preview.locator("body").evaluate(() => innerWidth))
    .toBeLessThan(1280);
});

test("width feedback opens a temporary wide comparison from phone settings", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/lab/?template=business");
  const device = page.getByLabel("Device", { exact: true });
  await device.selectOption("phone");
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  const viewport = () => preview.locator("body").evaluate(() => innerWidth);
  const wrapper = preview.locator('[data-preview-target="wrapper"]');
  const measure = () =>
    wrapper.evaluate((node) => node.getBoundingClientRect().width);
  await expect.poll(viewport).toBe(390);
  await expect(wrapper).toHaveClass(/ly-wrapper--content/);
  const phoneWidth = await measure();

  await page
    .getByRole("button", { name: "Open settings", exact: true })
    .click();
  const settings = page.getByLabel("Settings section", { exact: true });
  await settings.selectOption("Page layout");
  const width = page.getByLabel("Content width", { exact: true });
  await width.focus();
  await width.selectOption("wide");
  await expect(width).toBeFocused();
  await expect(wrapper).toHaveClass(/ly-wrapper--wide/);
  expect(await measure()).toBe(phoneWidth);

  const edit = page.getByRole("group", { name: "Last edit", exact: true });
  await expect(edit).toContainText(/look the same on narrow screens/i);
  const wideSample = edit.getByRole("button", {
    name: "View wide sample",
    exact: true,
  });
  await expect(wideSample).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(wideSample).toBeInViewport({ ratio: 1 });
  await wideSample.click();
  await expect.poll(viewport).toBe(2048);
  const wideWidth = await measure();
  await edit.getByRole("button", { name: "Before", exact: true }).click();
  await expect(wrapper).toHaveClass(/ly-wrapper--content/);
  expect(await measure()).toBeLessThan(wideWidth);
  await edit.getByRole("button", { name: "After", exact: true }).click();
  await expect.poll(measure).toBe(wideWidth);

  await settings.selectOption("Style and colors");
  const mode = page.getByLabel("Display mode", { exact: true });
  await mode.selectOption("dark");
  await expect(edit).toContainText(/Display mode changed.*dark/i);
  await expect.poll(viewport).toBe(2048);
  const returnToDevice = page.getByRole("button", {
    name: "Return to selected device",
    exact: true,
  });
  await expect(returnToDevice).toBeInViewport({ ratio: 1 });
  await returnToDevice.click();
  await expect.poll(viewport).toBe(390);
  await expect(device).toHaveValue("phone");
  await expect(device).toBeFocused();
  await expect(mode).toHaveValue("dark");
  await settings.selectOption("Page layout");
  await expect(width).toHaveValue("wide");
});

test("each page arrangement responds on the full sample website", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  await page.getByRole("button", { name: "Page layout", exact: true }).click();
  await page
    .getByRole("button", { name: "View wide sample", exact: true })
    .click();
  await page.getByLabel("Content width", { exact: true }).selectOption("wide");
  const select = page.getByLabel("Page arrangement", { exact: true });
  const recipes = await select
    .locator("option")
    .evaluateAll((options) =>
      options.map((option) => (option as HTMLOptionElement).value),
    );
  const recipe = page
    .frameLocator('iframe[title="Website design preview"]')
    .locator('[data-preview-target="layout"]');
  const signatures = new Map<string, string>();
  for (const value of recipes) {
    await select.selectOption(value);
    await expect(recipe).toHaveAttribute("data-ly-recipe", value);
    const signature = await recipe.evaluate((node) => {
      const box = node.getBoundingClientRect();
      const regions = [
        ...node.children,
        ...node.querySelectorAll("nav button"),
      ];
      return JSON.stringify(
        regions.map((element) => {
          const rect = element.getBoundingClientRect();
          return [rect.x - box.x, rect.y - box.y, rect.width].map(Math.round);
        }),
      );
    });
    expect(
      signatures.get(signature),
      `Page arrangement ${value} needs a distinct result`,
    ).toBeUndefined();
    signatures.set(signature, value);
  }
  expect(signatures.size).toBe(recipes.length);
});

test("each layout personality has distinct geometry across sample arrangements", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  await page.getByRole("button", { name: "Page layout", exact: true }).click();
  await page
    .getByRole("button", { name: "View wide sample", exact: true })
    .click();
  await page.getByLabel("Content width", { exact: true }).selectOption("wide");
  await page.getByText("Advanced layout geometry", { exact: true }).click();
  const personality = page.getByLabel("Layout personality", { exact: true });
  const choices = await personality
    .locator("option")
    .evaluateAll((options) =>
      options.map((option) => (option as HTMLOptionElement).value),
    );
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  const root = preview.locator("[data-scenario-root]");
  const recipe = preview.locator('[data-preview-target="layout"]');
  const arrangement = page.getByLabel("Page arrangement", { exact: true });
  const geometry = new Map<string, string[]>();
  for (const pattern of ["split-hero", "app-shell", "gallery"]) {
    await arrangement.selectOption(pattern);
    await expect(recipe).toHaveAttribute("data-ly-recipe", pattern);
    for (const choice of choices) {
      await personality.selectOption(choice);
      await expect(root).toHaveAttribute("data-ly-layout", choice);
      const measurements = await recipe.evaluate((node) => {
        const style = getComputedStyle(node);
        return [
          style.gridTemplateColumns,
          style.gap,
          node.getBoundingClientRect().width,
        ].join("|");
      });
      geometry.set(choice, [...(geometry.get(choice) ?? []), measurements]);
    }
  }
  const recorded = new Map<string, string>();
  for (const [choice, measurements] of geometry) {
    const signature = measurements.join("\n");
    expect(
      recorded.get(signature),
      `Layout personality ${choice} needs a distinct result`,
    ).toBeUndefined();
    recorded.set(signature, choice);
  }
  expect(recorded.size).toBe(20);
});

test("each layout primitive has a distinct rendered result on the marketing template", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  await page.getByRole("button", { name: "Page layout", exact: true }).click();
  await page.getByText("Advanced layout geometry", { exact: true }).click();
  const control = page.getByLabel("Primitive", { exact: true });
  const values = await control
    .locator("option")
    .evaluateAll((options) =>
      options.map((option) => (option as HTMLOptionElement).value),
    );
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  const observed = new Map<string, string>();
  for (const value of values) {
    await control.selectOption(value);
    const target = preview
      .locator('[data-template-primitive="' + value + '"]')
      .first();
    await expect(target).toBeInViewport();
    const geometry = await target.evaluate((node) => {
      const bounds = node.getBoundingClientRect();
      return JSON.stringify([
        [bounds.width, bounds.height].map(Math.round),
        ...Array.from(node.querySelectorAll("h1, h2, h3, button, nav"))
          .slice(0, 6)
          .map((item) => {
            const rect = item.getBoundingClientRect();
            return [rect.x - bounds.x, rect.y - bounds.y, rect.width].map(
              Math.round,
            );
          }),
      ]);
    });
    expect(
      observed.get(geometry),
      value + " needs a visually distinct arrangement",
    ).toBeUndefined();
    observed.set(geometry, value);
  }
  expect(observed.size).toBe(22);
});

test("each named palette color paints its described sample state", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  await expect(preview.getByRole("heading", { level: 1 })).toBeVisible();
  await page
    .getByRole("button", { name: "Style and colors", exact: true })
    .click();
  const palette = page.getByLabel("Palette", { exact: true });
  await palette.selectOption({ index: 1 });
  await page
    .getByRole("button", { name: "Advanced colors", exact: true })
    .click();

  for (const [role, label] of Object.entries(STUDIO_COLOR_ROLES)) {
    await test.step(label, async () => {
      const input = page.getByLabel(label + " color", { exact: true });
      await input.fill("#2c68a4");
      const sample =
        role === "primary" || role === "primary-text"
          ? preview.locator('[data-preview-target="action"]')
          : preview.locator('[data-palette-color="' + role + '"]');
      const property =
        role === "focus"
          ? "outline-color"
          : role === "border"
            ? "border-top-color"
            : /^(text|link)|-text$/.test(role)
              ? "color"
              : "background-color";
      await expect
        .poll(() =>
          sample.evaluate(
            (node, styleProperty) =>
              getComputedStyle(node).getPropertyValue(styleProperty),
            property,
          ),
        )
        .toBe("rgb(44, 104, 164)");
      if (role === "primary" || role === "primary-text")
        await expect(sample).toHaveAttribute("data-preview-highlight", "");
    });
  }
});

test("all styles, palettes, and modes produce observable appearance changes", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  await page
    .getByRole("button", { name: "Style and colors", exact: true })
    .click();
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  const root = preview.locator("[data-scenario-root]");
  const samplePaint = () =>
    root.evaluate((node) =>
      JSON.stringify(
        [
          node,
          ...node.querySelectorAll(
            'h1, [data-preview-target="action"], .usk-card',
          ),
        ]
          .slice(0, 7)
          .map((element) => {
            const style = getComputedStyle(element);
            return [
              style.color,
              style.backgroundColor,
              style.backgroundImage,
              style.fontFamily,
              style.borderRadius,
              style.boxShadow,
            ];
          }),
      ),
    );
  for (const [label, attribute] of [
    ["Visual style", "data-ui"],
    ["Palette", "data-theme"],
    ["Display mode", "data-mode"],
  ] as const) {
    const control = page.getByLabel(label, { exact: true });
    const values = await control
      .locator("option")
      .evaluateAll((options) =>
        options.map((option) => (option as HTMLOptionElement).value),
      );
    const signatures = new Map<string, string>();
    for (const value of values) {
      await control.selectOption(value);
      if (value === "native")
        await expect(root).not.toHaveAttribute(attribute, /.+/);
      else await expect(root).toHaveAttribute(attribute, value);
      const signature = await samplePaint();
      expect(signatures.get(signature), label + " " + value).toBeUndefined();
      signatures.set(signature, value);
    }
  }
});

test("each icon family supplies artwork and the treatment changes the icon", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  await page
    .getByRole("button", { name: "Style and colors", exact: true })
    .click();
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  const icon = preview.locator('[data-preview-target="icon"] usk-icon');
  const family = page.getByLabel("Icon family", { exact: true });
  const values = await family
    .locator("option")
    .evaluateAll((options) =>
      options.map((option) => (option as HTMLOptionElement).value),
    );
  const readArtwork = () =>
    icon.evaluate(
      (node) => node.shadowRoot?.querySelector("svg")?.outerHTML || "",
    );
  const artwork = new Set<string>();
  for (const value of values.slice(1)) {
    const before = await readArtwork();
    await family.selectOption(value);
    await expect(icon).toHaveAttribute("data-pack", value);
    if (value !== "minimal-saas")
      await expect.poll(readArtwork).not.toBe(before);
    await expect(icon.locator("svg")).toBeVisible();
    artwork.add(await readArtwork());
  }
  expect(artwork.size).toBe(values.length - 1);
  await page
    .getByLabel("Visual style", { exact: true })
    .selectOption("art-deco");
  await family.selectOption("auto");
  await expect(icon).toHaveAttribute("data-pack", "art-deco");
  await expect(icon.locator("svg")).toBeVisible();
  const renderedInks = () =>
    icon.evaluate((node) =>
      Array.from(node.shadowRoot?.querySelectorAll("svg path") ?? []).map(
        (shape) => getComputedStyle(shape).fill,
      ),
    );
  await expect
    .poll(async () => new Set(await renderedInks()).size)
    .toBeGreaterThan(1);
  await page
    .getByLabel("Icon treatment", { exact: true })
    .selectOption("monochrome");
  await expect(icon).toHaveAttribute("data-variant", "monochrome");
  await expect.poll(async () => new Set(await renderedInks()).size).toBe(1);
});

test("stagger reveals the newsletter archive temporarily and honors reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/lab/?template=newsletter");
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  await expect(
    preview.getByRole("heading", { name: "A little perspective, delivered." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Motion", exact: true }).click();
  await page.getByText("Advanced animation", { exact: true }).click();
  const interval = page.getByLabel("Stagger interval (ms)", { exact: true });
  await interval.fill("125");
  await expect(
    page.getByRole("button", { name: "Return to Landing", exact: true }),
  ).toHaveCount(0);
  await interval.press("Enter");
  await expect(
    preview.getByRole("region", { name: "Issue archive" }),
  ).toHaveAttribute("data-preview-highlight", "");
  await expect(interval).toBeFocused();
  await page.getByRole("button", { name: "Play stagger", exact: true }).click();
  await expect(
    page.getByText("Reduced motion is on. The preview remains still.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByLabel("Sample page", { exact: true })).toHaveValue(
    "landing",
  );
  await page
    .getByRole("button", { name: "Return to Landing", exact: true })
    .click();
  await expect(
    preview.getByRole("heading", { name: "A little perspective, delivered." }),
  ).toBeVisible();
});

test("each starter exposes its collection, headline, and customized main action", async ({
  page,
}) => {
  for (const [template, collection] of [
    ["business", "Service cards"],
    ["storefront", "Product collection"],
    ["newsletter", "Issue archive"],
    ["blog", "Story collection"],
    ["industrial", "Process stations"],
    ["inventory", "Stock summary"],
  ] as const) {
    await test.step(template, async () => {
      await page.goto("/lab/?template=" + template);
      const preview = page.frameLocator(
        'iframe[title="Website design preview"]',
      );
      await expect(preview.locator("[data-website-type]")).toHaveAttribute(
        "data-website-type",
        template,
      );
      await page.getByRole("button", { name: "Content", exact: true }).click();
      const headline = page.getByLabel("Headline", { exact: true });
      await headline.fill("A clearer " + template + " site");
      await headline.press("Enter");
      await expect(
        preview.getByRole("heading", {
          name: "A clearer " + template + " site",
        }),
      ).toBeInViewport();
      const action = page.getByLabel("Main action", { exact: true });
      await action.fill("Try this sample");
      await action.press("Enter");
      await expect(
        preview.locator('[data-preview-target="action"]'),
      ).toContainText("Try this sample");
      await page
        .getByRole("button", { name: "Page layout", exact: true })
        .click();
      await page.getByText("Advanced layout geometry", { exact: true }).click();
      await page.getByLabel("Primitive", { exact: true }).selectOption("stack");
      await page
        .getByLabel("Primitive", { exact: true })
        .selectOption("mosaic");
      const region = preview.getByRole("region", {
        name: collection,
        exact: true,
      });
      await expect(
        region.locator('[data-preview-target="primitive"]'),
      ).toHaveAttribute("data-template-primitive", "mosaic");
      await expect(region.locator("[data-preview-highlight]")).toBeInViewport();
    });
  }
});

test("retained examples also demonstrate advanced settings on their own content", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  for (const [example, collection] of [
    ["booking", "Service appointments"],
    ["portal", "Client records"],
    ["components", "Interface examples"],
    ["primitives", "Layout examples"],
  ] as const) {
    await page.getByRole("button", { name: "Content", exact: true }).click();
    const additional = page.getByLabel("Additional example", { exact: true });
    if (!(await additional.isVisible()))
      await page
        .getByText("More examples and advanced previews", { exact: true })
        .click();
    await additional.selectOption(example);
    const section = preview.getByRole("region", { name: collection });
    await expect(section).toBeVisible();
    await page
      .getByRole("button", { name: "Page layout", exact: true })
      .click();
    await page.getByText("Advanced layout geometry", { exact: true }).click();
    const primitive = page.getByLabel("Primitive", { exact: true });
    await primitive.selectOption("grid");
    await primitive.selectOption("stack");
    await expect(section.locator("[data-preview-highlight]")).toHaveAttribute(
      "data-template-primitive",
      "stack",
    );
    await page.getByRole("button", { name: "Motion", exact: true }).click();
    await page
      .getByLabel("Animation to preview", { exact: true })
      .selectOption("motionStagger");
    await page
      .getByRole("button", { name: "Play stagger", exact: true })
      .click();
    await expect(
      page.getByText("Stagger finished.", { exact: true }),
    ).toBeVisible();
  }
});

test("the guide and mobile settings leave the edited sample visible and focused", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/lab/?template=business");
  await page.getByRole("button", { name: "Guide", exact: true }).click();
  await page
    .getByRole("button", { name: "Edit the headline", exact: true })
    .click();
  const headline = page.getByLabel("Headline", { exact: true });
  await expect(headline).toBeFocused();
  await expect(headline).toBeInViewport({ ratio: 1 });
  const tip = page.getByText(/Change Headline and press Enter/);
  await expect(tip).toBeVisible();
  await headline.fill("A clearer sample");
  await headline.press("Enter");
  await expect(headline).toBeFocused();
  await expect(headline).toBeInViewport({ ratio: 1 });
  const iframe = page.locator('iframe[title="Website design preview"]');
  /** Count the portion of the sample the phone editor actually displays. */
  const visibleHeight = () =>
    iframe.evaluate((element) => {
      const sample = element.getBoundingClientRect();
      const canvas = element
        .closest(".workbench-canvas")!
        .getBoundingClientRect();
      const header = document
        .querySelector(".site-header")!
        .getBoundingClientRect();
      return (
        Math.min(innerHeight, canvas.bottom, sample.bottom) -
        Math.max(header.bottom, canvas.top, sample.top)
      );
    });
  await expect.poll(visibleHeight).toBeGreaterThanOrEqual(160);
  await expect(tip).toHaveCount(0);
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  await expect(
    preview.getByRole("heading", { name: "A clearer sample" }),
  ).toBeInViewport();
  await expect(
    preview.locator('[data-preview-target="headline"][data-preview-highlight]'),
  ).toBeInViewport();

  await page.setViewportSize({ width: 360, height: 740 });
  await expect.poll(visibleHeight).toBeGreaterThanOrEqual(160);
  await expect(
    page.getByLabel("Settings section", { exact: true }),
  ).toBeVisible();
});

test("first-time guidance can be dismissed and reopened from the editor", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  await expect(
    page.getByRole("button", { name: "Start the walkthrough", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Dismiss walkthrough prompt", exact: true })
    .click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Start the walkthrough", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Guide", exact: true }).click();
  await page
    .getByRole("button", { name: "Play a transition", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Play entrance", exact: true }),
  ).toBeFocused();
});

test("phone users can tap motion controls while the sample remains visible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/lab/?template=business");
  await page
    .getByRole("button", { name: "Open settings", exact: true })
    .click();
  await page
    .getByLabel("Settings section", { exact: true })
    .selectOption("Motion");
  await page
    .getByRole("button", { name: "Play entrance", exact: true })
    .click();
  await expect(
    page.getByText("Entrance finished.", { exact: true }),
  ).toBeVisible();
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  await expect(
    preview.locator('[data-preview-target="headline"][data-preview-highlight]'),
  ).toBeInViewport({ ratio: 0.3 });
  expect(
    await page.evaluate(() => {
      const canvas = document
        .querySelector(".studio-canvas")!
        .getBoundingClientRect();
      const settings = document
        .querySelector(".inspector-panel")!
        .getBoundingClientRect();
      const reference = document
        .querySelector(".studio-reference")!
        .getBoundingClientRect();
      const viewport = document
        .querySelector(".studio-preview-frame")!
        .getBoundingClientRect();
      const siteHeader = document
        .querySelector(".site-header")!
        .getBoundingClientRect();
      const controls = document
        .querySelector(".inspector-scroll")!
        .getBoundingClientRect();
      return (
        canvas.bottom <= settings.top &&
        settings.bottom <= reference.top &&
        viewport.top >= siteHeader.bottom - 2 &&
        Math.min(innerHeight, controls.bottom) - controls.top >= 140
      );
    }),
  ).toBe(true);
});

test("hover lift is observable on the action and in the explicit demonstration", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  await page.getByRole("button", { name: "Interactions", exact: true }).click();
  const strength = page.getByLabel("Hover strength", { exact: true });
  await strength.selectOption("strong");
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  const action = preview.getByRole("button", {
    name: "Request a quote",
    exact: true,
  });
  await expect(action).toHaveAttribute("data-preview-highlight", "");
  await action.hover();
  await expect
    .poll(() =>
      action.evaluate((node) => ({
        hover: node.matches(":hover"),
        lift: getComputedStyle(node).translate,
      })),
    )
    .toEqual({ hover: true, lift: "0px -8px" });
  await page
    .getByRole("button", { name: "Show hover on the sample", exact: true })
    .click();
  await expect(action).toHaveAttribute("data-preview-hover", "");
  await expect(action).toHaveCSS("translate", "0px -8px");

  const demonstration = page.getByRole("button", {
    name: "Show hover on the sample",
    exact: true,
  });
  const translations = new Set<string>();
  for (const value of ["none", "subtle", "balanced", "strong"]) {
    await strength.focus();
    await strength.selectOption(value);
    await expect(strength).toBeFocused();
    await demonstration.click();
    await expect(action).toHaveAttribute("data-preview-hover", "");
    const lift = await action.evaluate(async (node) => {
      await Promise.allSettled(
        node.getAnimations().map((animation) => animation.finished),
      );
      return getComputedStyle(node).translate;
    });
    translations.add(lift);
  }
  expect(translations.size).toBe(4);
});

test("all four elevation modes change the template's actual service cards", async ({
  page,
}) => {
  await page.goto("/lab/?template=business");
  await page.getByRole("button", { name: "Interactions", exact: true }).click();
  const control = page.getByLabel("Elevation", { exact: true });
  const preview = page.frameLocator('iframe[title="Website design preview"]');
  const section = preview.getByRole("region", { name: "Service cards" });
  const cards = section.locator(".usk-card");
  const shadows = () =>
    cards.evaluateAll((nodes) =>
      nodes.map((node) => getComputedStyle(node).boxShadow),
    );
  await expect(cards).toHaveCount(3);
  const distinctShadows = new Set<string>();
  let previous: string[] = [];
  await control.focus();
  for (const level of ["1", "2", "3"]) {
    await control.selectOption(level);
    await expect(section.locator("[data-preview-highlight]")).toBeInViewport();
    await expect.poll(shadows).not.toEqual(previous);
    await expect.poll(async () => new Set(await shadows()).size).toBe(1);
    previous = await shadows();
    distinctShadows.add(previous[0]);
  }
  expect(distinctShadows.size).toBe(3);
  await control.selectOption("mixed");
  await expect.poll(async () => new Set(await shadows()).size).toBe(3);
  await expect(control).toBeFocused();
});

test("a preview that fails to load can be retried with the current design", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let blocked = true;
  await page.route("**/studio-preview/", (route) =>
    blocked ? route.abort() : route.continue(),
  );
  await page.clock.install();
  await page.goto("/lab/?template=business");
  await expect(
    page.getByText("Opening preview…", { exact: true }),
  ).toBeInViewport();
  await page.clock.fastForward(12500);
  const retry = page.getByRole("button", {
    name: "Retry preview",
    exact: true,
  });
  await expect(retry).toBeInViewport({ ratio: 1 });
  blocked = false;
  await retry.click();
  await expect(
    page
      .frameLocator('iframe[title="Website design preview"]')
      .getByRole("heading", { level: 1 }),
  ).toHaveText("Good work starts with a clear direction.");
  await expect(retry).toHaveCount(0);
});
