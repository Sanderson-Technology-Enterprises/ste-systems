# Legacy Lab browser coverage

The December 2026 library upgrade uses the `quality:studio` gate and focused
public-page browser checks. The broader `quality` browser stage selected 342
cases. The run was stopped after confirming that some tests still expect the
previous Lab workbench. The suite and its configuration are available for a
separate migration.

The current Lab starts with a website type chooser. After selection, an isolated
preview renders the design and the Settings panel exposes the available controls.
Some older tests expect an immediate `[data-workbench-preview]` element, an
`Application workspace` button, or a `Copy configuration JSON` action. Migrate
those assertions to the equivalent preview, settings, and Review and save
flows. The focused checks now open the current Studio chooser and the developer
reference disclosure where needed.

## Files to review

The following files contain one or more legacy selectors or actions. They also
contain current browser coverage, so review and migrate individual cases.

- `tests/browser/audit-improvements.spec.ts`
- `tests/browser/capabilities.spec.ts`
- `tests/browser/client-playground.spec.ts`
- `tests/browser/configuration-motion.spec.ts`
- `tests/browser/home-presentation.spec.ts`
- `tests/browser/motion-showcase.spec.ts`
- `tests/browser/motion.spec.ts`
- `tests/browser/routes.spec.ts`
- `tests/browser/site-spacing.spec.ts`
- `tests/browser/site.spec.ts`
- `tests/browser/workbench-geometry.spec.ts`
- `tests/browser/workbench-links.spec.ts`
- `tests/browser/workbench-recipes.spec.ts`
- `tests/browser/workbench.spec.ts`
