# STE Systems

## Client design studio

The design studio at `/lab/` is a static, account-free planning tool with six website starters and additional examples. Choose a visual style, palette, page arrangement, icon treatment, and motion. Save independent options A and B or download a versioned `.ste-design.json` file. The project brief and notes stay in that file. A compressed visual link carries rendering choices within an 8 KiB URL limit. Local autosave and Undo support work in progress. Sample transactions use local demonstration data.

Open **Guide** to jump to the headline field, page arrangement picker, or entrance playback. Committed edits outline and reveal their targets in the sample while focus stays in the editor. **Before** and **After** compare the last edit on the same sample page and device. Use **Undo** and **Redo** beside the sample to revisit recent visual edits.

Use **View wide sample** in the width feedback or in **Page layout** to compare content measures at 2048 px. **Return to selected device** stays above the sample while the wide view is active. Open **Motion** to use the playback bar above the sample. On phones, **Play larger preview** fits the full Stagger sequence into view.

Open **Save and export** to print a design preference brief or browser PDF, download a representative PNG, and export technical JSON, theme CSS, or starter markup. Preview artwork comes from the installed `ui-style-kit-icons@2.0.0` package. `npm run assets:build` copies it to generated public assets for root and subpath hosting.

The complete studio runtime is pinned to:

```sh
npm install @sanderson-technology-enterprises/ste-usk-react@2.5.0 @sanderson-technology-enterprises/motion-style-css@1.1.0 ui-style-kit-css@2.9.0 ui-style-kit-icons@2.0.0 layout-style-css@3.2.3 interactive-surface-css@1.7.3 next@16.4.6 react@19.3.1 react-dom@19.3.1 modern-screenshot@4.7.0
```

Run `npm run docs:generate` after changing the studio's JSDoc contracts and `npm run docs:check` to detect generated API drift. The source of truth is the TypeScript code, not the generated Markdown in `docs/api/studio/`.

Run `npm run quality:studio` for the focused local client-studio gate. The broader
browser suite runs through `npm run quality` and includes cases tracked in the
[legacy browser coverage notes](docs/legacy-browser-coverage.md).

[STE Systems](https://stesystems.com/) is the accessible four-library design system from Sanderson Technology Enterprises LLC. It demonstrates how structure, visual identity, interaction, and lifecycle motion can share one semantic HTML contract.

- Product owner: [Sanderson Technology Enterprises LLC](https://sandersontechnologyenterprises.com/)
- Custom platform work: [Customized Platforms](https://customizedplatforms.com/)
- Live site: [stesystems.com](https://stesystems.com/)
- Source: [Sanderson-Technology-Enterprises/ste-systems](https://github.com/Sanderson-Technology-Enterprises/ste-systems)
- Deployment target: Render Static Site

## Ecosystem resources

| Layer     | Package                                                    | Repository                                                                         | Wiki                                                                                                              | npm                                                                                     | Demo                                                           |
| --------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Structure | `layout-style-css@3.2.3`                                   | [Repository](https://github.com/Foscat/Layout-Style-CSS)                           | [Wiki](https://github.com/Foscat/Layout-Style-CSS/wiki)                                                           | [npm](https://www.npmjs.com/package/layout-style-css)                                   | [Live demo](https://foscat.github.io/Layout-Style-CSS/)        |
| Identity  | `ui-style-kit-css@2.9.0`                                   | [Repository](https://github.com/Foscat/ui-style-kit-css)                           | [Wiki](https://github.com/Foscat/ui-style-kit-css/wiki)                                                           | [npm](https://www.npmjs.com/package/ui-style-kit-css)                                   | [Live demo](https://foscat.github.io/ui-style-kit-css/)        |
| Behavior  | `interactive-surface-css@1.7.3`                            | [Repository](https://github.com/Foscat/Interactive-Surface-CSS)                    | [Wiki](https://github.com/Foscat/Interactive-Surface-CSS/wiki)                                                    | [npm](https://www.npmjs.com/package/interactive-surface-css)                            | [Live demo](https://foscat.github.io/Interactive-Surface-CSS/) |
| Motion    | `@sanderson-technology-enterprises/motion-style-css@1.1.0` | [Repository](https://github.com/Sanderson-Technology-Enterprises/motion-style-css) | [Integration](https://github.com/Sanderson-Technology-Enterprises/motion-style-css/blob/main/docs/INTEGRATION.md) | [npm](https://www.npmjs.com/package/@sanderson-technology-enterprises/motion-style-css) | [Live Lab](https://stesystems.com/lab/#motion)                 |

## Adoption matrix

Every package is independently useful. The showcase documents and renders all
supported combinations so teams can begin with one responsibility and add
layers without changing ownership boundaries.

| Path                   | Libraries                       | Recommended entry points                                                                                                                      |
| ---------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Layout only            | Layout                          | `layout-style-css`                                                                                                                            |
| UI only                | UI                              | `ui-style-kit-css/visual.css`                                                                                                                 |
| Interaction only       | Interaction                     | `interactive-surface-css/standalone-preset.css`                                                                                               |
| Layout + UI            | Layout, UI                      | `ui-style-kit-css/visual.css`, `layout-style-css`                                                                                             |
| Layout + interaction   | Layout, interaction             | `interactive-surface-css/standalone-preset.css`, `layout-style-css`                                                                           |
| UI + interaction       | UI, interaction                 | `ui-style-kit-css/visual.css`, `ui-style-kit-css/interactive-surface-theme.css`, `interactive-surface-css/state-core.css`                     |
| Complete stack         | Layout, UI, interaction         | `ui-style-kit-css/visual.css`, `ui-style-kit-css/interactive-surface-theme.css`, `interactive-surface-css/state-core.css`, `layout-style-css` |
| Motion only            | Motion                          | `@sanderson-technology-enterprises/motion-style-css/styles.css` and its public controller                                                     |
| Full stack with motion | Layout, UI, interaction, motion | Foundational entries above, followed by the motion stylesheet and public controller                                                           |

## Install with npm

To install and run this repository, use Node.js 22.14.0 or newer:

```bash
npm ci
npm run build
npm start
```

The production start command serves the static `out/` export at
`http://127.0.0.1:3000/`. Build first; Next.js server mode is incompatible with
this project's `output: "export"` configuration. Use `npm run dev` for development
with live updates.

Production is hosted on Render. The obsolete GitHub Pages deployment workflow
and its PR verification check have been removed. The existing `build:pages`,
`preview:prepare`, and `preview:serve` commands remain optional local subpath
compatibility tools; they do not publish or deploy the application.

The npm build commands record installed package identity at `out/build-identity.json`.
See [Studio build identity](docs/studio-build-identity.md) for the scope and limits
of that public receipt.

CodeQL uses GitHub's default setup to scan JavaScript and TypeScript. Its language
selection must match the tracked source: GitHub Actions analysis is excluded while
this repository has no workflows. If workflows are introduced, enable Actions
analysis alongside them. Verify all checks on the current PR head before merging.

Override the production port with `PORT` or `npm start -- --port 4173`.
To listen on another interface, use `npm start -- --hostname 0.0.0.0`.

On Windows PowerShell, use `npm.cmd` in place of `npm` if execution policy blocks
`npm.ps1`; for example, `npm.cmd ci` and `npm.cmd start`. No execution-policy
change is required. The manifest explicitly approves the locked `esbuild`,
`unrs-resolver`, and optional macOS `fsevents` installation scripts used by the
build, lint, and file-watching tooling. Review those approvals when their
transitive dependency versions change.

The current install retains moderate `minimatch` audit warnings in the lint-tool
dependency chain. Avoid `npm audit fix --force`: its proposed ESLint/Next config
downgrades are incompatible with this project. Next.js and Sharp are pinned to
patched releases; the remaining lint-tool advisories require compatible upstream
updates.

Install the exact aligned foundational releases:

```bash
npm install ui-style-kit-css@2.9.0 layout-style-css@3.2.3 interactive-surface-css@1.7.3
```

Then load the package entry points in ownership order. UI Style Kit establishes
paint and theme tokens, Interactive Surface adds state mechanics, and Layout
Style owns final geometry.
Layout Style CSS 3.2.3 uses the v3 structural contract and adds resilient
Mosaic and Action Bar compositions, four specialized personalities, canonical
recipe and area attributes, and application-owned container queries for
product-specific topology.

```ts
import "ui-style-kit-css/visual.css";
import "ui-style-kit-css/interactive-surface-theme.css";
import "interactive-surface-css/state-core.css";
import "layout-style-css";
```

UI Style Kit 2.9.0 exposes 20 visual systems and 25 themes through stable
semantic classes such as `.usk-card`,
`.usk-field`, `.usk-input`, and `.usk-button`. The earlier `.ui-*` component
classes remain compatibility aliases. Set `data-ui-variant` on semantic
buttons, badges, and alerts when a contextual treatment is required. Keep
preset-prefixed classes for advanced typography, placement, sizing, and
preset-only extras; switching `data-ui` should not require renaming semantic
component classes. Native controls now inherit each preset's geometry,
material, border, depth, and indicator language while explicit shared themes
retain precedence.

Interactive Surface CSS 1.7 adds transient
`data-surface-feedback="success|error|attention"` outcomes. Applications must
remove the attribute after the visible feedback window and announce the result
through visible status text or an `aria-live` region.

## Use the libraries locally

The site itself installs the libraries and the matching React component package
as direct dependencies. Global CSS entry points load from `app/layout.tsx`.
The React package stylesheet composes the CSS libraries once in ownership order
and adds the shared `usk-*` component styles.

```ts
import "@sanderson-technology-enterprises/ste-usk-react/styles.css";
```

## Use the CDN

For static HTML consumers, keep this exact order in the document head:

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/ui-style-kit-css@2.9.0/dist/ui-style-kit.visual.min.css"
/>
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/ui-style-kit-css@2.9.0/styles/interactive-surface-theme.css"
/>
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/interactive-surface-css@1.7.3/state-core.css"
/>
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/layout-style-css@3.2.3/dist/layout-style-css.min.css"
/>
```

The versions are intentionally pinned so production interfaces do not change when a package publishes a new release.

## Isolated integration fixtures

The integration laboratory builds deterministic iframe fixtures from the exact
installed package exports before local development or artifact inspection:

```bash
npm run fixtures:build
```

The `predev`, `prebuild`, and `prebuild:pages` hooks run the generator
automatically. Generated files live under `public/fixtures/generated/` and are
intentionally ignored by Git. Each fixture copies CSS from local, pinned
`node_modules` package exports; it does not load runtime styles from a CDN.
The featured complete-stack iframe mirrors the Lab menu's active layout, preset,
palette, and mode; single- and two-package fixtures keep their fixed baseline.

Validate the catalog, package versions, copied bytes, safe paths, semantic
hooks, and deterministic output with:

```bash
npm run test:fixtures
```

## Quality gate

Run the full source, export, and rendered browser gate before handoff:

```bash
npm run quality
```

`quality` includes formatting, linting, type checks, unit/source contracts, deterministic
fixture safety and byte-parity checks, a subpath compatibility export build, export
verification, exhaustive Chromium desktop/mobile QA, and representative Firefox
and WebKit coverage.

## Search ownership verification

Optional search-console verification is configured at build time through the
server-owned `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` variables.
Both values are blank by default in `.env.example`; the export omits each meta
tag until a real, non-empty token is supplied. Never commit production tokens.

After the Render custom-domain deployment is live, submit the canonical sitemap
directly in Google Search Console and Bing Webmaster Tools:

```text
https://stesystems.com/sitemap.xml
```

## Company and privacy

The developer path leads directly to the source, package resources, and exact
adoption recipes. Organizations can work with
[Sanderson Technology Enterprises LLC](https://sandersontechnologyenterprises.com/)
on creator-owned platforms, private systems, admin tools, and operational
workflows, or visit [Customized Platforms](https://customizedplatforms.com/)
for tailored platform delivery.

The static showcase currently includes no analytics or tracking integration and
sets no first-party cookies. It stores only the selected Lab UI configuration in
browser `localStorage`; that preference remains on the device and is not
transmitted by the site.

## Local CSS policy

This project exists to demonstrate four CSS libraries, so local CSS should stay
small. Prefer library classes such as `ly-wrapper`, `ly-section`, `ly-grid`,
`ly-card-grid`, `ly-stack`, `ly-cluster`, `ly-surface`, `ly-app-shell`, and
`interactive-surface` before adding a project-specific class.

Use `app/globals.css` only for site-specific glue: brand marks, the custom
observatory orbit, a small number of semantic helper styles, and responsive
connections that the packages cannot infer from the markup.

## Shared markup contract

The libraries coordinate through four root attributes while preserving semantic HTML:

```html
<main
  class="ly-root"
  data-ly-layout="bento"
  data-ui="minimal-saas"
  data-theme="midnight-gold"
  data-mode="dark"
>
  <!-- Semantic application content -->
</main>
```

## Hero observatory interaction

The homepage's `HomeObservatory` is intentionally interactive. The orbit
controls select one ecosystem layer, update the package summary, and expose
repository, wiki, npm, and demo links for that selected package.

When changing this component, keep the orbit controls as real buttons with
visible focus states and `aria-pressed` state. If the visual treatment changes
back toward pure decoration, remove button affordances instead of leaving
non-functional clickable-looking dots.

Use `/?site-mode=light`, `/?site-mode=dark`, or `/?site-mode=contrast` to inspect
the live homepage with its real menu and orbit controls. This mode preview stays
separate from Lab configuration URLs and storage. See the
[homepage presentation review](docs/home-presentation-review.md) for the count,
contrast, tablet-card, action-label and logo corrections. The earlier local
logo-only snapshot is obsolete and must not be used for interaction checks.

## Website roadmap reference

The stable technical counting destination is https://stesystems.com/#configuration-reference.
It explains the installed-manifest factors behind 77,968,800 preset configurations.
The public React overview remains https://stesystems.com/components/#atlas-react.
See [the three-site roadmap implementation record](docs/website-roadmap-2026-10-19.md) for scope, review captures, and release status.

## Motion Style CSS

Motion Style CSS supplies 17 paired presets and choreography on dedicated shells. Try `/lab/#motion`, read `/components/#atlas-motion`, or use the static reference at `/components/reference/#atlas-motion`.

The Motion Lab and embedded guide share a pseudo-browser with six working
specimen panels: actions, forms, progress, activity data, feedback, and review.
Choose all 20 layouts, seven recipes, three densities, 20 visual styles, and
26 color schemes (25 named palettes plus each preset's native scheme). Those
choices account for 218,400 layout and appearance combinations. Seven wrapper
widths, three display modes, and one of 17 named motion presets give 77,968,800
preset configurations. The 22-primitive layout explorer supports further layout
composition. Edits, filtering, and confirmation use local demo state.

The homepage’s **Explore every configuration** link opens these controls. Try the
three Interactive Surface reflex effects and four hover intensity settings.
Modals retain focus management while Motion Style animates their show/hide
phases; tooltip content also animates in and out. **Custom colors & client theme
export** edits the active palette and copies actual RGB variable objects as JSON
or CSS, including native material roles. Copy output remains available manually
when the clipboard is unavailable.

The main Lab uses one workbench with Appearance, Layout, Interaction, Motion, and
Export groups. Its resizable inspector snaps closed like an editor side panel,
remembers its width, and becomes a drawer below 1024px. Desktop inspector controls
and preview content scroll independently in an aligned viewport-height frame;
narrow or short screens use normal page flow. Application recipes retain readable
content sections instead of squeezing shell regions into card columns. The editor
keeps a stable appearance while the preview changes. See [the workbench record](docs/lab-workbench.md).

Configuration changes apply immediately by default. **Animate configuration changes**
is an explicit opt-in. Manual playback and modal/tooltip presence retain enabled,
random entrance, exit, direction, easing, duration, delay, and stagger settings.
Open **Motion settings** to choose fixed effects and slider values. Settings are shared
across the current app session; a reload restores random defaults. Reduced-motion
preferences take priority. Main Lab recipes and densities are also included in
shareable configuration URLs. See [the motion showcase implementation record](docs/motion-showcase.md)
for ownership, timing ranges, and focused verification.

The optional STE USK React 2.5.0 `/motion` adapter retains exiting children and cancels superseded effects. The root React stylesheet and motion stylesheet are each imported once in the application layout.

Install the optional React motion integration and its four aligned CSS peers:

```bash
npm install @sanderson-technology-enterprises/ste-usk-react@2.5.0 @sanderson-technology-enterprises/motion-style-css@1.1.0 ui-style-kit-css@2.9.0 layout-style-css@3.2.3 interactive-surface-css@1.7.3
```

```tsx
// Import both stylesheets once at the application entry.
import "@sanderson-technology-enterprises/ste-usk-react/styles.css";
import "@sanderson-technology-enterprises/motion-style-css/styles.css";
import { Motion } from "@sanderson-technology-enterprises/ste-usk-react/motion";

// Keep layout outside this shell and painted components inside it.
<Motion present={visible} enter={{ preset: "cascade" }}>
  <p>Content stays mounted while its exit completes.</p>
</Motion>;
```

Move focus before hiding interactive content. Keep the default reduced-motion preference enabled. Framework-free consumers can use the same stylesheet with the public `enter`, `exit`, `stagger`, and `cancel` controller exports.
