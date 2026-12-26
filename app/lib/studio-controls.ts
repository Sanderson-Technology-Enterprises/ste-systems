import { SCENARIOS, type Scenario } from "../data/studio-scenarios";

/** Names used by the editor and the actual template regions it can reveal. */
export const STUDIO_EFFECTS = {
  template: ["Website template", "page"],
  screen: ["Sample page", "page"],
  device: ["Preview size", "page"],
  name: ["Business name", "brand"],
  headline: ["Page headline", "headline"],
  action: ["Main action", "action"],
  style: ["Website style", "page"],
  palette: ["Website palette", "page"],
  mode: ["Display mode", "page"],
  icons: ["Brand icon", "icon"],
  width: ["Content width", "wrapper"],
  arrangement: ["Page arrangement", "layout"],
  spacing: ["Section spacing", "layout"],
  personality: ["Layout personality", "layout"],
  primitive: ["Section structure", "primitive"],
  elevation: ["Surface depth", "surface"],
  hover: ["Hover lift", "action"],
  motionEntrance: ["Entrance on the page headline", "headline", "entrance"],
  motionExit: ["Exit on the page headline", "headline", "exit"],
  motionStagger: ["Stagger on the sample items", "list", "stagger"],
  motionChange: ["Design-change transition", "page", "change"],
} as const;

/** Public palette roles offered by the editor, with their use in a template. */
export const STUDIO_COLOR_ROLES = {
  bg: "Page background",
  surface: "Panel background",
  "surface-strong": "Raised panel",
  "surface-soft": "Subtle panel",
  text: "Body text",
  "text-muted": "Supporting text",
  border: "Panel border",
  primary: "Primary action",
  "primary-hover": "Primary action on hover",
  "primary-text": "Primary action text",
  secondary: "Secondary action",
  "secondary-hover": "Secondary action on hover",
  "secondary-text": "Secondary action text",
  accent: "Accent badge",
  "accent-text": "Accent badge text",
  success: "Success message",
  "success-text": "Success message text",
  warning: "Warning message",
  "warning-text": "Warning message text",
  danger: "Validation error",
  "danger-text": "Validation error text",
  link: "Inline link",
  focus: "Keyboard focus ring",
} as const;

export type StudioColorRole = keyof typeof STUDIO_COLOR_ROLES;
export type StudioControl =
  keyof typeof STUDIO_EFFECTS | `color:${StudioColorRole}`;
export type StudioMotionControl = Extract<StudioControl, `motion${string}`>;

/** Playback buttons address the same sample regions as the motion settings. */
export const STUDIO_PLAYBACK = {
  motionEntrance: "Play entrance",
  motionExit: "Play exit",
  motionStagger: "Play stagger",
  motionChange: "Test design-change transition",
} as const satisfies Record<StudioMotionControl, string>;
export type StudioMotionTest = "entrance" | "exit" | "stagger" | "change";
export type TemplateLandmark = "page" | "header" | "main" | "footer";

/** These primitives apply to the actual page landmarks in website starters. */
export function isTemplateLandmark(
  primitive?: string,
): primitive is TemplateLandmark {
  return (
    primitive === "page" ||
    primitive === "header" ||
    primitive === "main" ||
    primitive === "footer"
  );
}

/** An editor-only instruction. Serial numbers distinguish replays of the same control. */
export interface StudioInspection {
  sequence: number;
  control: StudioControl;
  play?: boolean;
  suppressAutoMotion?: boolean;
  comparisonScreen?: string;
  fitStagger?: boolean;
}

/** Validate the small, enumerated command before resolving any DOM target. */
export function readStudioInspection(
  value: unknown,
): StudioInspection | undefined {
  if (!value || typeof value !== "object") return;
  const {
    control,
    sequence,
    play,
    suppressAutoMotion,
    comparisonScreen,
    fitStagger,
  } = value as Partial<StudioInspection>;
  if (
    typeof control !== "string" ||
    typeof sequence !== "number" ||
    !Number.isSafeInteger(sequence) ||
    sequence < 1
  )
    return;
  if (
    !Object.hasOwn(STUDIO_EFFECTS, control) &&
    !(
      control.startsWith("color:") &&
      Object.hasOwn(STUDIO_COLOR_ROLES, control.slice(6))
    )
  )
    return;
  return {
    control,
    sequence,
    play: play === true,
    suppressAutoMotion: suppressAutoMotion === true,
    comparisonScreen:
      typeof comparisonScreen === "string" ? comparisonScreen : undefined,
    fitStagger: control === "motionStagger" && fitStagger === true,
  };
}

/** Resolve a visible target, using a template's actual collection screen when needed. */
export function studioEffect(
  control: StudioControl,
  scenario: Scenario,
  screen: string,
  primitive?: string,
  comparisonScreen?: string,
) {
  const template = SCENARIOS.find((entry) => entry.id === scenario)!;
  const sameScreen = template.screens.find(
    (entry) => entry === comparisonScreen,
  );
  if (control.startsWith("color:")) {
    const role = control.slice(6) as StudioColorRole;
    return {
      label: STUDIO_COLOR_ROLES[role],
      target:
        role === "bg"
          ? "page"
          : role === "primary" || role === "primary-text"
            ? "action"
            : "palette-sample",
      screen:
        sameScreen ??
        (role === "primary" || role === "primary-text"
          ? template.screens[0]
          : screen),
      role,
    };
  }
  const [label, target, motion] =
    STUDIO_EFFECTS[control as keyof typeof STUDIO_EFFECTS];
  if (target === "primitive" && isTemplateLandmark(primitive))
    return {
      label: studioScreenLabel(primitive) + " structure",
      target,
      screen: sameScreen ?? screen,
    };
  const starter = template.screens[0];
  const collection = scenario === "newsletter" ? "archive" : starter;
  const targetScreen =
    target === "list" || target === "primitive" || target === "surface"
      ? collection
      : target === "headline" || target === "action"
        ? starter
        : screen;
  return { label, target, screen: sameScreen ?? targetScreen, motion };
}

/** Turn a portable screen ID into a label in the editor. */
export function studioScreenLabel(screen: string) {
  return screen.charAt(0).toUpperCase() + screen.slice(1).replaceAll("-", " ");
}
