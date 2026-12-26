# Website design studio

Choose a starter at `/lab/` or open a saved design. The editor and the sample both remain available while you work. The preview toolbar changes the sample page or viewport. **Compare** keeps saved alternatives A and B, and **Save and export** manages the design file, visual link, image, and printable brief.

## Follow a change in the sample

1. Open **Guide** and choose a step to go directly to the headline field, page arrangement picker, or entrance playback button.
2. Commit an edit to bring the affected area into view and outline it. Text and timing edits commit their highlight on Enter or when you leave the field. Focus stays in the editor while the sample scrolls. Finishing a guide step clears its tip, and on phones the guide scrolls the settings pane to the selected field.
3. When the relevant area is on another sample page, the preview opens that page for inspection. Use **Return to** to resume the previous page. The page and settings saved in the design remain available during the demonstration.
4. Read the last-edit summary below the sample and use **Before** and **After** to compare the effect on the same page and device. If you prefer **Before**, select **Revert this edit** to undo the latest visual edit.
5. Use **Undo** and **Redo** to step through up to ten visual edits from **Recent edits**. Each step preserves unrelated project details and saves the resulting design. A new edit after Undo starts a new sequence from that point. The history resets when you reopen the studio or replace the design.

**Content** edits the business name, headline, and main action. **Style and colors** applies the style, palette, display mode, and icons. Advanced colors highlight a real surface, action state, or message in the sample. **Page layout** applies the content width, page arrangement, spacing, personality, and primitive. Width limits can look identical on a narrow viewport. Use **View wide sample** beside the width edit feedback to compare both values at 2048 px. The wide preview keeps **Return to selected device** above the sample while you scroll and edit other settings. Returning restores the selected viewport and focuses its control. Structural primitives demonstrate the page, header, main content, or footer. Collection primitives rearrange actual service cards, products, issues, stories, equipment stations, or stock metrics.

**Interactions** shows hover lift on the actual sample action and elevation on its content surfaces. **Show hover on the sample** is available on touch screens. Sample forms, carts, stock changes, and operator actions use local demonstration data.

## Try Motion Style CSS

Open **Motion** and pick a preset, or use **Advanced animation** to change the entrance, exit, easing, duration, delay, or stagger interval. **Direction** becomes available when an entrance or exit uses Slide, Curtain, or Scanline. The playback bar stays above the sample as you scroll through settings. Selecting a motion setting cues its demonstration. Use the animation picker to choose another demonstration. **Entrance** and **Exit** use the headline, **Stagger** uses the sample items, and **Design change** applies a temporary mode change. **Animate design changes** uses the chosen entrance when a visual setting changes. **Replay** repeats the last demonstration, and **Stop and reset** restores the preview. Reduced motion takes priority while the affected area stays highlighted.

On phones, select **Stagger** and choose **Play larger preview** to fit the whole collection in the live sample. Choose **Back to settings** to return to the last motion setting you used.

## Preview and design files

On desktop, the editing tabs share one row with **Compare** and **Save and export** on the right. The settings and sample scroll independently. On phones, **Sample page** and **Device** share the top row of the preview toolbar. **Settings** and **Fullscreen** are in the row below. Open **Settings** and use **Settings section** to switch panels below the sample. A same-origin frame renders the template at the selected viewport. Each report is tied to its render request. Highlights, temporary screens, last-edit comparisons, and test playback belong to the editor session. Saved alternatives A and B, exported images, and the printable brief use the working design and sample.

Legacy links and designs use the same portable plan schema. The installed STE libraries own layout, visual style, interaction states, and motion. Editor-specific presentation uses scoped styles for the preview, its outline, and responsive settings.

## Site spacing and logo

Wrapper padding is at least 2px; visible control, href-anchor and text-span padding is at
least 2px vertically and 3px horizontally. Larger preset values remain in place.
Technical Blueprint receives the compact floor explicitly. Unsupported `ly-pad-3`
uses were replaced with the installed padding API. Browser chrome and inspector
interiors use 16px. Zero-step primitive padding exports its effective 2px inset.

Rendered tests exposed zero block padding in Bento and Industrial Utility, plus
flush table wrappers in five presets. Scoped site policy restores only the missing
axes/regions; no installed package is patched. The contrast review also found the
Blueprint light danger badge at 4.26:1. A scoped 90% danger/10% body-ink mix restores
AA; remove that exception when an admitted upstream version corrects it.
The public stepper has no orientation prop. A site-owned stage class removes its
horizontal fixed flex basis when composed as a vertical Layout stack, keeping
rows content-sized while allowing descriptions to wrap on phones.

Light-mode navigation places the unchanged logo artwork on `#07111f` with 6px
padding, retaining its proportions and leaving adjacent brand text on the header.

Workspace navigation links use 8px vertical and 12px horizontal padding with 44px
minimum targets. Prose links retain inline flow. Local workspace fragments scroll
and focus their destination inside a bounded preview without moving the editor.
The published inline-link reset is handled separately in its own cascade layer.

## Application recipe composition

Application sample state stays in CombinedWorkbench. Reusable overview, KPI,
design-system, activity and configuration sections adapt to the selected recipe.
Card-grid and Gallery place header/navigation above five real content cards and
the footer below. Structured recipes retain canonical recipe areas; List-detail
and Split-hero group header/navigation with primary content and keep configuration
in the supporting region. Public Cards, Layout.Grid/Recipe/Surface/Header/Footer,
Button, Badge, ProgressBar and Text own the component implementation.

Narrative grid tracks reserve 22rem plus the public card margins. Compact metrics
remain separate. A prepaint fit guard first evaluates the public automatic recipe,
then selects its documented manual stacked mode if main is below the smaller of
28rem and available width, or the recipe overflows. Width and configuration changes
re-probe; height-only notifications do not. Scrollbar gutters remain stable. The
scoped public shell-min token removes inherited full-page height. Frame and fit
state never enter client exports. Changing views resets preview scrolling; ordinary
configuration edits preserve it.

Tooltip fitting selects a public placement inside the preview scrollport before
paint. Library positioning and ARIA stay intact; native modal top-layer behavior
escapes the scroll boundary. Existing entrance/exit motion is retained.

## Verification and delivery

The current studio checks exercise rendered feedback through `tests/dev-browser/preview-feedback.spec.ts` and the exported design studio, consultation, and motion cases in `npm run test:studio:browser`. Run `npm run quality:studio` after generating the JSDoc reference with `npm run docs:generate`. Edit the TypeScript source for changes to generated API pages.

### Earlier workbench reviews

The accumulated pre-commit integration review is recorded in
[lab-pr-readiness.md](lab-pr-readiness.md), including Pages asset-path repairs,
fixture landmark names, final spacing corrections and the native rendered replay.

Focused cases live in `tests/inspector-state.test.ts`, `tests/motion-settings.test.ts`,
`tests/browser/workbench.spec.ts`, `tests/browser/site-spacing.spec.ts`, and the
updated motion/route cases. Run individual cases rather than a full suite. The
spacing sweep covers all 20 presets, both native and named schemes, and all three
modes. The cases exercise representative workflows across the selectable inventory.
The additional frame correction is documented in
[workbench-frame-correction.md](workbench-frame-correction.md), including focused
geometry, anchor, overlay and responsive checks and the separate final native gate.

Retain the composition audit and record with actual rendered evidence. Gnomie
Browser Commander's native browser check passed on 2026-11-04: pointer resizing,
snapping closed, restoring the remembered width, and light-mode logo inspection.
That initial logo-only check used a static fixture and did not prove homepage
interaction or complete light-mode contrast. The follow-up
[homepage presentation review](home-presentation-review.md) replaces it with the
live `/?site-mode=light` page and separately verifies its menu, number, card
geometry, text contrast and footer logo. Earlier profile/focus failures remain
in the local activity journal.
Local, CI, commit, publication and deployment proof stay separate.

Workbench configuration actions share one atomic callback and polite announcement
for layout, recipe, density, visual style, palette and mode changes. Isolated
fixture controls compose public UI button variants with interaction hooks; a
missing library remains inert. Fixture headings use a site-owned wrapping rule
for narrow embedded documents. See the PR handoff for the CI findings and focused
replays, including the fully loaded nine-frame accessibility check.
