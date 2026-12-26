import {
  createDesignPlan,
  parseDesignPlan,
  type DesignPlan,
  type VisualDesign,
} from "./design-plan";

export const PREVIEW_CHANNEL = "ste-design-preview";
export const PREVIEW_PROTOCOL_VERSION = 1;

/** Operations accepted by the same-origin preview document. */
export type PreviewCommand = "hello" | "render" | "capture" | "stop";

/** Reports emitted by the installed preview document. */
export type PreviewEvent =
  "ready" | "rendered" | "image" | "contrast" | "screen" | "status" | "error";

/** Minimum rendering projection; project research and consultation notes never cross the frame boundary. */
export type PreviewRenderModel = Pick<
  DesignPlan,
  "design" | "preview" | "revision"
> & {
  copy: Pick<DesignPlan["project"], "name" | "headline" | "action">;
  specimen?: boolean;
};

/** Derives identical rendering inputs for live previews, comparisons, and captures. */
export function previewModel(plan: DesignPlan): PreviewRenderModel {
  return {
    revision: plan.revision,
    design: plan.design,
    preview: plan.preview,
    copy: {
      name: plan.project.name,
      headline: plan.project.headline,
      action: plan.project.action,
    },
  };
}

/** Compare portable values, including arrays of design preferences. */
function sameValue(left: unknown, right: unknown) {
  return (
    Object.is(left, right) || JSON.stringify(left) === JSON.stringify(right)
  );
}

/** Apply changed fields whose working values still match the source snapshot. */
function applyFields<T extends object>(working: T, from: T, to: T): T {
  const updated = { ...working };
  const fields = new Set(Object.keys(from).concat(Object.keys(to))) as Set<
    keyof T
  >;
  for (const field of fields) {
    if (
      sameValue(from[field], to[field]) ||
      !sameValue(working[field], from[field])
    )
      continue;
    if (Object.hasOwn(to, field)) updated[field] = to[field];
    else Reflect.deleteProperty(updated, field);
  }
  return updated;
}

/** Apply the affected colors while preserving palette names edited afterward. */
function applyPalettes(
  working: VisualDesign["palettes"],
  from: VisualDesign["palettes"],
  to: VisualDesign["palettes"],
) {
  const updated = applyFields(working, from, to);
  for (const [scope, palette] of Object.entries(working)) {
    const source = from[scope];
    const target = to[scope];
    if (sameValue(source, target) || sameValue(palette, source)) continue;
    updated[scope] = {
      name:
        source && target && palette.name === source.name
          ? target.name
          : palette.name,
      variables: applyFields(
        palette.variables,
        source?.variables ?? {},
        target?.variables ?? {},
      ),
    };
  }
  return updated;
}

/** Apply a visual edit in either direction while retaining unrelated working values. */
export function applyPreviewEdit(
  plan: DesignPlan,
  from: PreviewRenderModel,
  to: PreviewRenderModel,
): DesignPlan {
  const working = previewModel(plan);
  const design = working.design;
  return {
    ...plan,
    project: {
      ...plan.project,
      ...applyFields(working.copy, from.copy, to.copy),
    },
    design: {
      ...applyFields(design, from.design, to.design),
      configuration: applyFields(
        design.configuration,
        from.design.configuration,
        to.design.configuration,
      ),
      primitive: applyFields(
        design.primitive,
        from.design.primitive,
        to.design.primitive,
      ),
      motion: applyFields(design.motion, from.design.motion, to.design.motion),
      palettes: applyPalettes(
        design.palettes,
        from.design.palettes,
        to.design.palettes,
      ),
    },
  };
}

/** Validates frame input with the same catalog contract used by portable documents. */
export function validatePreviewModel(
  value: PreviewRenderModel,
): PreviewRenderModel {
  const checked = parseDesignPlan({
    ...createDesignPlan(),
    revision: value.revision,
    design: value.design,
    preview: value.preview,
    project: { ...createDesignPlan().project, ...value.copy },
  }).plan;
  return { ...previewModel(checked), specimen: value.specimen === true };
}

/** Recognizes protocol metadata before either side interprets a message payload. */
export function isPreviewMessage(
  value: unknown,
): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === "object" &&
    "channel" in value &&
    value.channel === PREVIEW_CHANNEL &&
    "version" in value &&
    value.version === PREVIEW_PROTOCOL_VERSION
  );
}

/** Envelopes app-owned messages without coupling the public STE libraries to the studio. */
export function previewMessage(
  kind: PreviewCommand | PreviewEvent,
  fields: Record<string, unknown> = {},
) {
  return {
    channel: PREVIEW_CHANNEL,
    version: PREVIEW_PROTOCOL_VERSION,
    kind,
    ...fields,
  };
}
