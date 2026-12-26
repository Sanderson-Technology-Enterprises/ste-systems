"use client";

import {
  useMemo,
  useRef,
  useState,
  useEffect,
  type ChangeEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import { ConsultationBridge } from "./studio/ConsultationBridge";
import {
  Button,
  Form,
  InterfaceRoot,
  Modal,
  Layout,
} from "@sanderson-technology-enterprises/ste-usk-react";
import {
  LAYOUT_PERSONALITIES,
  LAYOUT_RECIPES,
  UI_PRESETS,
  UI_THEMES,
  getUiPrefix,
  type UiPreset,
} from "../data/catalog";
import {
  createDesignPlan,
  designDifferences,
  parseDesignPlan,
  saveAlternative,
  SCENARIOS,
  serializeDesignPlan,
  selectAlternative,
  type DesignPlan,
  type VisualDesign,
} from "../lib/design-plan";
import { encodeVisualLink } from "../lib/design-sharing";
import {
  applyPreviewEdit,
  previewModel,
  type PreviewRenderModel,
} from "../lib/preview-protocol";
import {
  buildThemeExport,
  colorToHex,
  hexToChannels,
} from "../lib/playground-options";
import { configurationMarkup } from "../lib/configuration";
import {
  STUDIO_COLOR_ROLES,
  studioEffect,
  studioScreenLabel,
  type StudioColorRole,
  type StudioControl,
  type StudioInspection,
  type StudioMotionControl,
} from "../lib/studio-controls";
import colorTokens from "../data/ui-color-tokens.json";
import { withBasePath } from "../lib/site";
import type { InspectorGroup } from "../lib/inspector-state";
import { describeContrast, type ContrastCheck } from "../lib/contrast";
import { useDesignPlan } from "./DesignPlanProvider";
import { WorkbenchInspector } from "./WorkbenchInspector";
import { PreviewFrame, type PreviewFrameHandle } from "./studio/PreviewFrame";
import { WebsiteTemplateGallery } from "./studio/WebsiteTemplateGallery";
import { StudioGuide } from "./studio/StudioGuide";
import {
  StudioMotionControls,
  StudioMotionPlayback,
} from "./studio/StudioMotionControls";
import { layoutPrimitives } from "./labs/LayoutExplorer";

const DIRECTIONS = [
  {
    name: "Clean",
    ui: "minimal-saas",
    theme: "native",
    recipe: "split-hero",
    description: "Open space and clear action.",
  },
  {
    name: "Warm",
    ui: "organic-modern",
    theme: "walnut-clay",
    recipe: "card-grid",
    description: "A human, welcoming feel.",
  },
  {
    name: "Editorial",
    ui: "paper-editorial",
    theme: "native",
    recipe: "gallery",
    description: "Strong stories and hierarchy.",
  },
  {
    name: "Bold",
    ui: "bauhaus",
    theme: "native",
    recipe: "split-hero",
    description: "Graphic confidence.",
  },
  {
    name: "Industrial",
    ui: "industrial-utility",
    theme: "native",
    recipe: "dashboard",
    description: "Practical, precise structure.",
  },
] as const;
/** Describes what the selected recipe does with actual sample regions. */
const ARRANGEMENT_DETAILS: Record<(typeof LAYOUT_RECIPES)[number], string> = {
  "app-shell": "Stacks navigation in a side rail beside the page.",
  dashboard: "Groups navigation beside the main content and supporting panel.",
  docs: "Keeps the header above a two-column reading layout.",
  "list-detail": "Puts the main content beside a wider detail panel.",
  "split-hero":
    "Puts the headline and main action beside the supporting panel.",
  gallery: "Gives the main content the full row with smaller items below.",
  "card-grid": "Places the main and supporting content in equal-width panels.",
};
/** Gallery labels and representative native swatches for all published style presets. */
const STYLE_DETAILS: Record<
  UiPreset,
  { description: string; swatches: readonly [string, string, string] }
> = {
  "minimal-saas": {
    description: "Clear interfaces with generous space.",
    swatches: ["#f6f8fc", "#18283d", "#5552e8"],
  },
  bento: {
    description: "Modular cards and soft contrast.",
    swatches: ["#eef2f8", "#24374f", "#6496c5"],
  },
  maximalist: {
    description: "Energetic layers and expressive color.",
    swatches: ["#1b1533", "#f0b823", "#dc4a8c"],
  },
  bauhaus: {
    description: "Geometric forms and primary color.",
    swatches: ["#f8f4e7", "#1859b9", "#d64034"],
  },
  tactile: {
    description: "Warm surfaces with physical detail.",
    swatches: ["#eee5d7", "#624d3c", "#c07e50"],
  },
  neumorphism: {
    description: "Soft relief and quiet controls.",
    swatches: ["#e7edf3", "#59718b", "#a6c0d5"],
  },
  retrofuturism: {
    description: "Optimistic forms with bright accents.",
    swatches: ["#222947", "#f09b7d", "#86d8e0"],
  },
  brutalism: {
    description: "Direct hierarchy and sharp edges.",
    swatches: ["#f5f0e6", "#161616", "#f03d2b"],
  },
  cyberpunk: {
    description: "Electric contrast and technical energy.",
    swatches: ["#10101f", "#d8f33f", "#e149cf"],
  },
  y2k: {
    description: "Playful gloss and turn-of-century color.",
    swatches: ["#ece9ff", "#6e40b9", "#eb70b8"],
  },
  "retro-glass": {
    description: "Translucent panels with nostalgic glow.",
    swatches: ["#182343", "#79c9d7", "#eab1cb"],
  },
  "editorial-luxe": {
    description: "Refined typography and elegant pacing.",
    swatches: ["#f8f5ee", "#282420", "#b3926c"],
  },
  "organic-modern": {
    description: "Natural shapes and welcoming warmth.",
    swatches: ["#f3eee3", "#435e4a", "#b68163"],
  },
  "industrial-utility": {
    description: "Functional surfaces and clear status.",
    swatches: ["#202a30", "#e1a02f", "#8da5a3"],
  },
  "technical-blueprint": {
    description: "Precise grid and schematic clarity.",
    swatches: ["#142947", "#9cc1d6", "#f2f6f8"],
  },
  "art-deco": {
    description: "Symmetry and richly framed accents.",
    swatches: ["#161d2b", "#cda859", "#efe8d9"],
  },
  clay: {
    description: "Rounded forms with friendly depth.",
    swatches: ["#f4e5d7", "#da8a6a", "#557b8f"],
  },
  "data-terminal": {
    description: "Dense information and high signal.",
    swatches: ["#0a1716", "#71c9a1", "#d6e5d7"],
  },
  "paper-editorial": {
    description: "Print-like rhythm and content focus.",
    swatches: ["#f7f4ec", "#272725", "#a84d3c"],
  },
  "neo-noir": {
    description: "Dark atmosphere and dramatic highlights.",
    swatches: ["#10121d", "#ddd0bd", "#8d78ce"],
  },
};
const SIMPLE_COLORS = ["primary", "accent", "bg", "surface", "text"] as const;
const EXTRA_COLORS = (
  Object.keys(STUDIO_COLOR_ROLES) as StudioColorRole[]
).filter((role) => !(SIMPLE_COLORS as readonly string[]).includes(role));
/** Keep the first-visit hint with local editor preferences. */
const GUIDE_STORAGE_KEY = "ste-systems:studio-guide-seen:v1";
const scopeOf = (design: VisualDesign) =>
  `${design.configuration.ui}:${design.configuration.theme}:${design.configuration.mode}`;

/** Keep the most recent committed edits available during this editor session. */
const VISUAL_HISTORY_LIMIT = 10;

/** The visual states for comparison, undo, and redo. */
interface StudioVisualEdit {
  before: PreviewRenderModel;
  after: PreviewRenderModel;
  control: StudioControl;
  summary: string;
}

/** Downloads a frozen client artifact without requiring an account or server. */
function download(
  name: string,
  data: Blob | string,
  type = "application/octet-stream",
) {
  const url = URL.createObjectURL(
    typeof data === "string" ? new Blob([data], { type }) : data,
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

/**
 * Provides the guided client workflow while keeping durable choices in DesignPlan.
 * Preview instructions stay with the editor while the plan stores durable choices.
 */
export function LabWorkbench() {
  const {
    plan,
    ready,
    saveStatus,
    notice,
    canUndo,
    update,
    open,
    undo,
    announce,
    pickerMode,
    hasDraft,
    chooseTemplate,
    showTemplates,
    resume,
  } = useDesignPlan();
  const [contrast, setContrast] = useState<ContrastCheck[]>([]);
  const [compare, setCompare] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [expandedPlayback, setExpandedPlayback] = useState(false);
  const [briefImage, setBriefImage] = useState("");
  const [briefPlan, setBriefPlan] = useState<DesignPlan | null>(null);
  const [shareLink, setShareLink] = useState("");
  const [advancedColors, setAdvancedColors] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wideSample, setWideSample] = useState(false);
  const wideReturn = useRef<HTMLButtonElement>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [showGuidePrompt, setShowGuidePrompt] = useState(false);
  const [guideTip, setGuideTip] = useState<{
    control: StudioControl;
    tip: string;
  }>();
  const [guidedPanel, setGuidedPanel] = useState<{
    group: InspectorGroup;
    field: string;
    sequence: number;
  }>();
  const guideButton = useRef<HTMLButtonElement>(null);
  const [inspection, setInspection] = useState<StudioInspection>();
  const inspectionSequence = useRef(0);
  const pendingTextEdits = useRef(new Map<StudioControl, PreviewRenderModel>());
  const [editHistory, setEditHistory] = useState<{
    edits: StudioVisualEdit[];
    applied: number;
  }>({ edits: [], applied: 0 });
  const lastEdit = editHistory.edits[editHistory.applied - 1];
  const [showBefore, setShowBefore] = useState(false);
  const showingWideSample = wideSample && !expandedPlayback;
  const showWideFeedback =
    !expandedPlayback && !wideSample && lastEdit?.control === "width";
  const afterColors = useRef<Partial<Record<StudioColorRole, string>>>({});
  const [playbackTarget, setPlaybackTarget] =
    useState<StudioMotionControl>("motionEntrance");
  const [lastPlayback, setLastPlayback] = useState<StudioMotionControl>();
  const lastMotionField = useRef<HTMLElement | null>(null);
  const expandedBack = useRef<HTMLButtonElement>(null);
  const returnFromPlayback = useRef<
    { focus: HTMLElement; inspection?: StudioInspection } | undefined
  >(undefined);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        setShowGuidePrompt(localStorage.getItem(GUIDE_STORAGE_KEY) !== "seen");
      } catch {
        setShowGuidePrompt(true);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  /** Persist only the dismissal of the onboarding prompt. */
  const acknowledgeGuide = () => {
    setShowGuidePrompt(false);
    try {
      localStorage.setItem(GUIDE_STORAGE_KEY, "seen");
    } catch {
      // The guide remains available during this editing session.
    }
  };

  /** Keep the guide available from the toolbar after its first-visit prompt. */
  const toggleGuide = () => {
    acknowledgeGuide();
    setGuideOpen((open) => !open);
  };

  /** Dismiss a completed exercise while leaving focus on its editor control. */
  const completeGuideStep = (control: StudioControl) => {
    setGuideTip((step) => (step?.control === control ? undefined : step));
  };
  /** Route a committed edit to its sample target while focus stays in the editor. */
  const inspect = (
    control: StudioControl,
    options: Omit<StudioInspection, "control" | "sequence"> = {},
  ) => {
    setInspection({
      control,
      sequence: ++inspectionSequence.current,
      ...options,
    });
  };

  /** Start fresh history when the editor restores or opens a different plan. */
  const clearVisualHistory = () => {
    setEditHistory({ edits: [], applied: 0 });
    setShowBefore(false);
    pendingTextEdits.current.clear();
  };
  const frame = useRef<PreviewFrameHandle>(null);
  const full = useRef<HTMLDivElement>(null);
  const fullOpener = useRef<HTMLButtonElement>(null);

  /** Replay the existing collection at the expanded preview's temporary fit. */
  const playExpandedStagger = () => {
    setLastPlayback("motionStagger");
    inspect("motionStagger", { play: true, fitStagger: true });
  };

  /** Expand the live frame before starting Stagger and remember the last timing field. */
  const openExpandedPlayback = (opener: HTMLButtonElement) => {
    const workbench = opener.closest("#workbench");
    const previous = {
      focus: lastMotionField.current?.isConnected
        ? lastMotionField.current
        : opener,
      inspection,
    };
    returnFromPlayback.current = previous;
    setExpandedPlayback(true);
    requestAnimationFrame(() => {
      if (returnFromPlayback.current !== previous) return;
      workbench?.scrollIntoView({ block: "start", behavior: "instant" });
      expandedBack.current?.focus({ preventScroll: true });
      playExpandedStagger();
    });
  };

  /** Restore the editor view and return to the control used before playback. */
  const closeExpandedPlayback = () => {
    const previous = returnFromPlayback.current;
    if (!previous) return;
    returnFromPlayback.current = undefined;
    frame.current?.stop();
    setExpandedPlayback(false);
    setInspection(
      previous.inspection && {
        ...previous.inspection,
        play: false,
        suppressAutoMotion: true,
      },
    );
    requestAnimationFrame(() => {
      const field =
        previous.focus.isConnected && previous.focus.getClientRects().length
          ? previous.focus
          : undefined;
      const launcher = document.getElementById("studio-play-larger");
      const target =
        field ??
        (launcher?.getClientRects().length
          ? launcher
          : document.getElementById("studio-play-animation"));
      target?.focus();
    });
  };
  const completeTemplateChoice = (id: string) => {
    setWideSample(false);
    setGuideTip(undefined);
    clearVisualHistory();
    chooseTemplate(id);
    inspect("template");
    setCompare(false);
    requestAnimationFrame(() => document.getElementById("lab-title")?.focus());
  };
  useEffect(() => {
    const changed = () => {
      if (document.fullscreenElement !== full.current) {
        setFullscreen(false);
        fullOpener.current?.focus();
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        document.fullscreenElement === full.current
      ) {
        event.preventDefault();
        void document.exitFullscreen();
      }
    };
    document.addEventListener("fullscreenchange", changed);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("fullscreenchange", changed);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const model = useMemo(() => previewModel(plan), [plan]);
  const beforeModel = useMemo(
    () =>
      showBefore && lastEdit
        ? previewModel(applyPreviewEdit(plan, lastEdit.after, lastEdit.before))
        : undefined,
    [showBefore, lastEdit, plan],
  );
  const design = plan.design,
    config = design.configuration;

  /** Record a committed visual edit without adding comparison state to the plan. */
  const rememberEdit = (
    before: PreviewRenderModel,
    after: PreviewRenderModel,
    control: StudioControl,
    summary?: string,
  ) => {
    if (
      !designDifferences(before.design, after.design).length &&
      JSON.stringify(before.copy) === JSON.stringify(after.copy)
    )
      return;
    const effect = studioEffect(
      control,
      after.preview.scenario,
      after.preview.screen,
      after.design.primitive.primitive,
    );
    const edit = {
      before,
      after,
      control,
      summary: summary ?? `${effect.label} updated.`,
    };
    setEditHistory(({ edits, applied }) => {
      const first = Math.max(0, applied - VISUAL_HISTORY_LIMIT + 1);
      const next = [...edits.slice(first, applied), edit];
      return { edits: next, applied: next.length };
    });
    setShowBefore(false);
    completeGuideStep(control);
  };

  /** Use the provider's current plan to capture an exact before and after pair. */
  const commitVisualEdit = (
    control: StudioControl,
    change: (current: DesignPlan) => DesignPlan,
    summary?: string,
  ) => {
    const revisions: {
      before?: PreviewRenderModel;
      after?: PreviewRenderModel;
    } = {};
    update((current) => {
      revisions.before = previewModel(current);
      const next = change(current);
      revisions.after = previewModel(next);
      return next;
    });
    if (revisions.before && revisions.after)
      rememberEdit(revisions.before, revisions.after, control, summary);
    inspect(control);
  };

  /** Apply editable design settings while preserving the provider's portable plan semantics. */
  const editDesign = (
    patch: Partial<VisualDesign>,
    control: StudioControl,
    summary?: string,
  ) => {
    commitVisualEdit(
      control,
      (current) => ({
        ...current,
        favorite: null,
        design: { ...current.design, ...patch },
      }),
      summary,
    );
  };

  /** Update the portable motion settings and reveal the appropriate sample region. */
  const changeMotion = (
    change: Partial<VisualDesign["motion"]>,
    effect: StudioMotionControl,
    summary?: string,
  ) => {
    editDesign(
      { motion: { ...design.motion, ...change } },
      effect,
      summary ?? "Motion settings updated.",
    );
    setPlaybackTarget(effect);
  };
  const brief = briefPlan ?? plan;
  const scope = scopeOf(design),
    palette = design.palettes[scope];
  const prefix = config.theme === "native" ? getUiPrefix(config.ui) : "usk";
  /** Apply a shared-library configuration and identify its effect in the preview. */
  const configuration = (
    patch: Partial<typeof config>,
    control: StudioControl,
    summary?: string,
  ) => {
    editDesign({ configuration: { ...config, ...patch } }, control, summary);
  };
  const project = (key: keyof DesignPlan["project"], value: string) =>
    update((p) => ({ ...p, project: { ...p.project, [key]: value } }));
  const preview = (patch: Partial<DesignPlan["preview"]>) =>
    update((p) => ({ ...p, preview: { ...p.preview, ...patch } }));
  const note = (key: keyof DesignPlan["notes"], value: string) =>
    update((p) => ({ ...p, notes: { ...p.notes, [key]: value } }));
  const resetSection = (section: "appearance" | "layout" | "animation") => {
    const defaults = createDesignPlan().design;
    if (section === "appearance") {
      editDesign(
        {
          configuration: {
            ...config,
            ui: defaults.configuration.ui,
            theme: defaults.configuration.theme,
            mode: defaults.configuration.mode,
          },
          palettes: {},
          iconPack: defaults.iconPack,
          iconVariant: defaults.iconVariant,
        },
        "style",
        "Appearance reset.",
      );
    }
    if (section === "layout") {
      editDesign(
        {
          configuration: {
            ...config,
            layout: defaults.configuration.layout,
            recipe: defaults.configuration.recipe,
            density: defaults.configuration.density,
          },
          wrapper: defaults.wrapper,
          primitive: defaults.primitive,
        },
        "arrangement",
        "Page layout reset.",
      );
    }
    if (section === "animation")
      changeMotion(defaults.motion, "motionEntrance", "Animation reset.");
  };
  const color = (role: StudioColorRole) => {
    const token = `--${prefix}-${role}-rgb`,
      stored = palette?.variables[token];
    if (stored) return colorToHex(stored);
    if (showBefore && afterColors.current[role])
      return afterColors.current[role];
    const root = frame.current?.getRoot();
    try {
      if (root)
        return colorToHex(getComputedStyle(root).getPropertyValue(token));
    } catch {
      /* A material can use a non-solid expression. */
    }
    return (
      (
        {
          primary: "#335d91",
          accent: "#ba7924",
          bg: "#ffffff",
          surface: "#f2f4f7",
          text: "#172235",
        } as Record<string, string>
      )[role] ?? "#777777"
    );
  };

  /** Switch the view while the editor's controls and exports keep the working design. */
  const showEditSide = (before: boolean) => {
    if (!lastEdit || before === showBefore) return;
    if (before) {
      afterColors.current = Object.fromEntries(
        (Object.keys(STUDIO_COLOR_ROLES) as StudioColorRole[]).map((role) => [
          role,
          color(role),
        ]),
      );
    }
    setShowBefore(before);
    const screen = studioEffect(
      lastEdit.control,
      model.preview.scenario,
      model.preview.screen,
      design.primitive.primitive,
    ).screen;
    inspect(lastEdit.control, {
      comparisonScreen: screen,
      suppressAutoMotion: true,
    });
  };

  /** Move one edit through history and reveal the sample region it affects. */
  const stepVisualHistory = (direction: "undo" | "redo") => {
    const undoing = direction === "undo";
    const index = editHistory.applied - (undoing ? 1 : 0);
    const edit = editHistory.edits[index];
    if (!edit || busy) return;
    const { before, after, control } = edit;
    const from = undoing ? after : before;
    const to = undoing ? before : after;
    const screen = studioEffect(
      control,
      model.preview.scenario,
      model.preview.screen,
      to.design.primitive.primitive,
    ).screen;
    update((current) => applyPreviewEdit(current, from, to));
    setEditHistory({ ...editHistory, applied: index + (undoing ? 0 : 1) });
    setShowBefore(false);
    inspect(control, { comparisonScreen: screen, suppressAutoMotion: true });
    announce(undoing ? "Visual edit undone." : "Visual edit redone.");
  };

  /** Share the undo action with the comparison and return focus to the preview toolbar. */
  const revertLastEdit = () => {
    stepVisualHistory("undo");
    document
      .getElementById("studio-sample-page")
      ?.focus({ preventScroll: true });
  };

  const setColor = (role: StudioColorRole, value: string) => {
    commitVisualEdit(
      `color:${role}`,
      (p) => {
        const key = scopeOf(p.design),
          variables = {
            ...p.design.palettes[key]?.variables,
            [`--${prefix}-${role}-rgb`]: hexToChannels(value),
          };
        return {
          ...p,
          design: {
            ...p.design,
            palettes: {
              ...p.design.palettes,
              [key]: {
                name: p.design.palettes[key]?.name || "My colors",
                variables,
              },
            },
          },
          favorite: null,
        };
      },
      `${STUDIO_COLOR_ROLES[role]} color set to ${value}.`,
    );
  };
  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024)
        throw new Error("Design files must be smaller than 2 MiB.");
      const result = parseDesignPlan(await file.text());
      clearVisualHistory();
      setInspection(undefined);
      open(result.plan, `Design file opened. ${result.warnings.join(" ")}`);
    } catch (error) {
      announce(
        `Design file was not opened: ${error instanceof Error ? error.message : "Invalid file."} Your working design is unchanged.`,
      );
    }
  };
  const makeLink = async () => {
    try {
      const link = await encodeVisualLink(plan, location.href);
      setShareLink(link);
      let copied = false;
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(link);
          copied = true;
        } catch {
          /* The visible link remains usable when clipboard permissions are denied. */
        }
      }
      announce(
        copied
          ? "Visual link copied. It contains no project copy or consultation notes."
          : "Visual link ready. Copy it from the Visual link field below. It contains no project copy or consultation notes.",
      );
    } catch (error) {
      announce(
        `${error instanceof Error ? error.message : "Could not create a link."} Download the complete design file.`,
      );
    }
  };
  const capture = async () => {
    setBusy(true);
    try {
      const result = await frame.current?.capture();
      if (!result || result.revision !== plan.revision)
        throw new Error("Design changed during capture. Try again.");
      setBriefImage(result.dataUrl);
      download(
        `ste-preview-r${result.revision}.png`,
        await (await fetch(result.dataUrl)).blob(),
      );
      announce(`Preview image downloaded from revision ${result.revision}.`);
    } catch (error) {
      announce(
        `Image capture failed: ${error instanceof Error ? error.message : "Unknown error."}`,
      );
    } finally {
      setBusy(false);
    }
  };
  const printBrief = async () => {
    setBusy(true);
    try {
      const frozen = structuredClone(plan),
        result = await frame.current?.capture();
      if (!result || result.revision !== frozen.revision)
        throw new Error(
          "The design changed while preparing the brief. Try again.",
        );
      setBriefPlan(frozen);
      setBriefImage(result.dataUrl);
      requestAnimationFrame(() => setTimeout(() => window.print(), 100));
      announce(`Brief prepared from revision ${frozen.revision}.`);
    } catch (error) {
      announce(
        `Brief preview image failed: ${error instanceof Error ? error.message : "Unknown error."} Download the design file for a complete handoff.`,
      );
    } finally {
      setBusy(false);
    }
  };
  const toggleFull = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      fullOpener.current?.focus();
      setFullscreen(false);
    } else if (full.current) {
      await full.current.requestFullscreen();
      setFullscreen(true);
    }
  };

  /** Treat the whole text edit as one preview comparison, even when the sample updates as it is typed. */
  const commitTextEdit = (control: StudioControl) => {
    const before = pendingTextEdits.current.get(control);
    if (!before) return;
    pendingTextEdits.current.delete(control);
    rememberEdit(before, model, control);
    inspect(control);
  };

  const field = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    multiline = false,
    control?: StudioControl,
  ) =>
    multiline ? (
      <Form.TextArea
        label={label}
        className="interactive-surface studio-field"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
      />
    ) : (
      <Form.Input
        id={control ? "studio-" + control : undefined}
        label={label}
        className="interactive-surface studio-field"
        value={value}
        onChange={(event) => {
          if (control) {
            if (!pendingTextEdits.current.has(control))
              pendingTextEdits.current.set(control, model);
            setShowBefore(false);
          }
          onChange(event.target.value);
        }}
        onBlur={() => control && commitTextEdit(control)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && control) commitTextEdit(control);
        }}
      />
    );
  const select = (
    label: string,
    value: string,
    choices: readonly (
      string | { value: string; label: string; disabled?: boolean }
    )[],
    onChange: (value: string, summary: string) => void,
    fieldClassName?: string,
    id?: string,
  ) => (
    <Form.Select
      className="interactive-surface studio-field"
      fieldClassName={fieldClassName}
      id={id}
      label={label}
      value={value}
      onChange={(event) => {
        const input = event.currentTarget;
        const previous =
          Array.from(input.options).find((option) => option.value === value)
            ?.label ?? value;
        const selected = input.selectedOptions[0];
        onChange(
          input.value,
          `${label} changed from ${previous} to ${selected.label}.`,
        );
      }}
    >
      {choices.map((item) => {
        const choice =
          typeof item === "string"
            ? { value: item, label: item.replaceAll("-", " ") }
            : item;
        return (
          <option
            key={choice.value}
            value={choice.value}
            disabled={choice.disabled}
          >
            {choice.label}
          </option>
        );
      })}
    </Form.Select>
  );
  const acceptedColors =
    config.theme === "native"
      ? colorTokens.native[config.ui]
      : colorTokens.shared;
  const colors = (roles: readonly StudioColorRole[]) => (
    <div className="studio-colors">
      {roles
        .filter((role) =>
          acceptedColors.includes("--" + prefix + "-" + role + "-rgb"),
        )
        .map((role) => (
          <div key={role} className="studio-color">
            <Form.Input
              className="interactive-surface"
              label={STUDIO_COLOR_ROLES[role] + " color"}
              type="color"
              value={color(role)}
              onChange={(event) => setColor(role, event.target.value)}
            />
            <code>{color(role)}</code>
          </div>
        ))}
    </div>
  );
  /** Expand the sample from an editor action and focus the preview's return control. */
  const openWideSample = () => {
    setWideSample(true);
    inspect("width", { suppressAutoMotion: true });
    requestAnimationFrame(() => wideReturn.current?.focus());
  };

  /** Restore the saved device viewport and resume focus on its selector. */
  const returnToSelectedDevice = () => {
    setWideSample(false);
    inspect("device", { suppressAutoMotion: true });
    const mobileDevice = document.getElementById("studio-device");
    const deviceControl = mobileDevice?.getClientRects().length
      ? mobileDevice
      : document.getElementById(`studio-viewport-${plan.preview.device}`);
    deviceControl?.focus();
  };

  const wideSampleAction = (
    <Button variant="secondary" disabled={busy} onClick={openWideSample}>
      View wide sample
    </Button>
  );
  const editReview = !expandedPlayback && lastEdit && (
    <div className="studio-last-edit" role="group" aria-label="Last edit">
      {showWideFeedback && (
        <div className="studio-width-feedback">
          <p>Width limits can look the same on narrow screens.</p>
          {wideSampleAction}
        </div>
      )}
      <p>{lastEdit.summary}</p>
      <div className="studio-last-edit-actions">
        <Button
          variant={showBefore ? "primary" : "secondary"}
          aria-pressed={showBefore}
          disabled={busy}
          onClick={() => showEditSide(true)}
        >
          Before
        </Button>
        <Button
          variant={showBefore ? "secondary" : "primary"}
          aria-pressed={!showBefore}
          disabled={busy}
          onClick={() => showEditSide(false)}
        >
          After
        </Button>
        {showBefore && (
          <Button variant="ghost" disabled={busy} onClick={revertLastEdit}>
            Revert this edit
          </Button>
        )}
      </div>
    </div>
  );
  const controls = (group: InspectorGroup): ReactNode => (
    <div
      className="studio-controls"
      onFocusCapture={
        group === "Motion"
          ? (event) => {
              if (
                event.target instanceof HTMLInputElement ||
                event.target instanceof HTMLSelectElement
              )
                lastMotionField.current = event.target;
            }
          : undefined
      }
    >
      {group === "Content" && (
        <>
          {showGuidePrompt && (
            <section className="studio-guide-prompt" aria-label="First visit">
              <p>Make a change and follow its outline in the sample.</p>
              <Button variant="secondary" onClick={toggleGuide}>
                Start the walkthrough
              </Button>
              <Button
                variant="ghost"
                aria-label="Dismiss walkthrough prompt"
                onClick={() => {
                  acknowledgeGuide();
                  guideButton.current?.focus();
                }}
              >
                Dismiss
              </Button>
            </section>
          )}
          <p>
            <strong>Website type</strong>
            <br />
            {SCENARIOS.find((item) => item.id === plan.preview.scenario)!.label}
          </p>
          <details>
            <summary className="interactive-surface">
              More examples and advanced previews
            </summary>
            {select(
              "Additional example",
              SCENARIOS.find((item) => item.id === plan.preview.scenario)
                ?.group === "website"
                ? ""
                : plan.preview.scenario,
              [
                {
                  value: "",
                  label: "Choose an additional example",
                  disabled: true,
                },
                ...SCENARIOS.filter((item) => item.group !== "website").map(
                  (item) => ({ value: item.id, label: item.label }),
                ),
              ],
              (value) => {
                if (!value) return;
                clearVisualHistory();
                inspect("template");
                preview({
                  scenario: value as DesignPlan["preview"]["scenario"],
                  screen: SCENARIOS.find((item) => item.id === value)!
                    .screens[0],
                });
              },
            )}
          </details>
          {field(
            "Business name",
            plan.project.name,
            (value) => project("name", value),
            false,
            "name",
          )}
          {field(
            "Headline",
            plan.project.headline,
            (value) => project("headline", value),
            false,
            "headline",
          )}
          {field(
            "Main action",
            plan.project.action,
            (value) => project("action", value),
            false,
            "action",
          )}
        </>
      )}
      {group === "Style and colors" && (
        <>
          <p>Choose a visual direction, then personalize its colors.</p>
          {select(
            "Visual style",
            config.ui,
            UI_PRESETS.map((item) => ({ value: item.id, label: item.label })),
            (ui, summary) =>
              configuration({ ui: ui as typeof config.ui }, "style", summary),
          )}
          {select(
            "Palette",
            config.theme,
            [
              { value: "native", label: "Style colors" },
              ...UI_THEMES.map((theme) => ({
                value: theme,
                label: theme.replaceAll("-", " "),
              })),
            ],
            (theme, summary) =>
              configuration(
                { theme: theme as typeof config.theme },
                "palette",
                summary,
              ),
          )}
          {select(
            "Display mode",
            config.mode,
            ["light", "dark", "contrast"],
            (mode, summary) =>
              configuration(
                { mode: mode as typeof config.mode },
                "mode",
                summary,
              ),
          )}
          <h3>Starting directions</h3>
          <div className="studio-directions">
            {DIRECTIONS.map((item) => (
              <Button
                variant="secondary"
                key={item.name}
                onClick={() =>
                  configuration(
                    {
                      ui: item.ui,
                      theme: item.theme,
                      recipe: item.recipe,
                    },
                    "style",
                    `${item.name} starting direction applied.`,
                  )
                }
              >
                <strong>{item.name}</strong>
                <span>{item.description}</span>
              </Button>
            ))}
          </div>
          <h3>Design gallery</h3>
          <Button
            variant="secondary"
            className="studio-text-button"
            onClick={() => setGalleryOpen((value) => !value)}
            aria-expanded={galleryOpen}
          >
            {galleryOpen ? "Hide" : "Browse"} all {UI_PRESETS.length} styles
          </Button>
          <h3>Icons</h3>
          {select(
            "Icon family",
            design.iconPack,
            [
              { value: "auto", label: "Follow visual style" },
              ...UI_PRESETS.map((item) => ({
                value: item.id,
                label: item.label,
              })),
            ],
            (value, summary) =>
              editDesign(
                { iconPack: value as typeof design.iconPack },
                "icons",
                summary,
              ),
          )}
          {select(
            "Icon treatment",
            design.iconVariant,
            ["themed", "monochrome"],
            (value, summary) =>
              editDesign(
                { iconVariant: value as typeof design.iconVariant },
                "icons",
                summary,
              ),
          )}
          <h3>Colors</h3>
          {colors(SIMPLE_COLORS)}
          <Button
            variant="secondary"
            className="studio-text-button"
            onClick={() => setAdvancedColors((value) => !value)}
            aria-expanded={advancedColors}
          >
            Advanced colors
          </Button>
          {advancedColors && colors(EXTRA_COLORS)}
          <p>Light and dark colors are stored in separate palette scopes.</p>
          <h3>Contrast</h3>
          <p>
            Measured solid text and background pairs. Textures and gradients
            need a manual review.
          </p>
          <ul>
            {contrast.slice(0, 8).map((check, index) => (
              <li key={index}>{describeContrast(check)}</li>
            ))}
          </ul>
          <Button onClick={() => resetSection("appearance")}>
            Reset appearance
          </Button>
        </>
      )}
      {group === "Page layout" && (
        <>
          <p>Choose the structure and room your content needs.</p>
          {select(
            "Content width",
            design.wrapper,
            [
              "compact",
              "prose",
              "content",
              "workspace",
              "wide",
              "full",
              "breakout",
            ],
            (value, summary) =>
              editDesign(
                { wrapper: value as typeof design.wrapper },
                "width",
                summary,
              ),
          )}
          {!wideSample && !showWideFeedback && (
            <>
              <p>
                View the sample at 2048 px to compare wider measures and
                arrangements.
              </p>
              {wideSampleAction}
            </>
          )}
          {select(
            "Page arrangement",
            config.recipe || "split-hero",
            LAYOUT_RECIPES,
            (value, summary) =>
              configuration(
                { recipe: value as typeof config.recipe },
                "arrangement",
                summary,
              ),
            undefined,
            "studio-page-arrangement",
          )}
          <p>{ARRANGEMENT_DETAILS[config.recipe || "split-hero"]}</p>
          {select(
            "Spacing",
            config.density || "normal",
            [
              { value: "compact", label: "Compact" },
              { value: "normal", label: "Comfortable" },
              { value: "spacious", label: "Spacious" },
            ],
            (value, summary) =>
              configuration(
                { density: value as typeof config.density },
                "spacing",
                summary,
              ),
          )}
          <details>
            <summary className="interactive-surface">
              Advanced layout geometry
            </summary>
            <p>
              Layout personality adjusts spacing and proportions in the selected
              arrangement. Primitive changes the layout of the outlined section.
            </p>
            {select(
              "Layout personality",
              config.layout,
              LAYOUT_PERSONALITIES,
              (value, summary) =>
                configuration(
                  { layout: value as typeof config.layout },
                  "personality",
                  summary,
                ),
            )}
            {select(
              "Primitive",
              design.primitive.primitive,
              Object.keys(layoutPrimitives),
              (value, summary) => {
                editDesign(
                  {
                    primitive: {
                      ...design.primitive,
                      primitive: value as typeof design.primitive.primitive,
                    },
                  },
                  "primitive",
                  summary,
                );
              },
            )}
          </details>
          <Button onClick={() => resetSection("layout")}>
            Reset page layout
          </Button>
        </>
      )}
      {group === "Motion" && (
        <StudioMotionControls
          motion={design.motion}
          onChange={changeMotion}
          playbackTarget={playbackTarget}
          onTarget={setPlaybackTarget}
          onReset={() => resetSection("animation")}
        />
      )}
      {group === "Interactions" && (
        <>
          {select(
            "Hover strength",
            design.intensity,
            ["none", "subtle", "balanced", "strong"],
            (value, summary) =>
              editDesign(
                { intensity: value as typeof design.intensity },
                "hover",
                summary,
              ),
          )}
          <p>
            Hover over the outlined action, or use the demonstration on a touch
            screen.
          </p>
          <Button
            variant="secondary"
            onClick={() => inspect("hover", { play: true })}
          >
            Show hover on the sample
          </Button>
          {select(
            "Elevation",
            String(design.level),
            [
              { value: "mixed", label: "Show all three levels" },
              ...([1, 2, 3] as const).map((level) => ({
                value: String(level),
                label: "Level " + level,
              })),
            ],
            (value, summary) => {
              editDesign(
                {
                  level:
                    value === "mixed" ? "mixed" : (Number(value) as 1 | 2 | 3),
                },
                "elevation",
                summary,
              );
            },
          )}
        </>
      )}
      {group === "Compare" && (
        <>
          <p>
            Save two independent directions. They use the same content, screen,
            and viewport.
          </p>
          {(["A", "B"] as const).map((key) => (
            <section key={key} className="studio-option">
              <h3>Option {key}</h3>
              {plan.alternatives[key] &&
                field("Name", plan.alternatives[key]!.name, (value) =>
                  update((p) => ({
                    ...p,
                    alternatives: {
                      ...p.alternatives,
                      [key]: { ...p.alternatives[key]!, name: value },
                    },
                  })),
                )}
              <Button
                onClick={() =>
                  update((p) =>
                    saveAlternative(
                      p,
                      key,
                      p.alternatives[key]?.name || `Option ${key}`,
                    ),
                  )
                }
              >
                Save as option {key}
              </Button>
              {plan.alternatives[key] && (
                <>
                  <p>
                    {plan.alternatives[key]!.design.configuration.ui} ·{" "}
                    {plan.alternatives[key]!.design.configuration.theme}
                  </p>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      clearVisualHistory();
                      update((p) => selectAlternative(p, key));
                      setCompare(false);
                    }}
                  >
                    Use option {key}
                  </Button>
                </>
              )}
            </section>
          ))}
          <Button
            onClick={() => setCompare((value) => !value)}
            disabled={!plan.alternatives.A || !plan.alternatives.B}
          >
            Compare options
          </Button>
          {compare && plan.alternatives.A && plan.alternatives.B && (
            <ul>
              {designDifferences(
                plan.alternatives.A.design,
                plan.alternatives.B.design,
              ).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          {field(
            "Why this direction?",
            plan.notes.rationale,
            (value) => note("rationale", value),
            true,
          )}
        </>
      )}
      {group === "Save and export" && (
        <>
          <p>
            Review your choices and bring a complete preference brief to your
            consultation.
          </p>
          {field("Plan title", plan.title, (value) =>
            update((p) => ({ ...p, title: value })),
          )}
          <p>
            Revision {plan.revision} · {saveStatus}
          </p>
          <p>
            {config.ui} · {config.theme} · {config.recipe} · {design.wrapper}{" "}
            width
          </p>
          <h3>Project brief</h3>
          {field(
            "Website purpose",
            plan.project.purpose,
            (value) => project("purpose", value),
            true,
          )}
          {field("Who is it for?", plan.project.audience, (value) =>
            project("audience", value),
          )}
          {field("Palette name", palette?.name || "My colors", (value) =>
            update((p) => ({
              ...p,
              design: {
                ...p.design,
                palettes: {
                  ...p.design.palettes,
                  [scope]: {
                    name: value,
                    variables: p.design.palettes[scope]?.variables || {},
                  },
                },
              },
            })),
          )}
          {field(
            "What you like",
            plan.notes.likes,
            (value) => note("likes", value),
            true,
          )}
          {field(
            "What you would change",
            plan.notes.dislikes,
            (value) => note("dislikes", value),
            true,
          )}
          {field(
            "Requests for STE",
            plan.notes.requests,
            (value) => note("requests", value),
            true,
          )}
          {field(
            "Open decisions",
            plan.notes.decisions,
            (value) => note("decisions", value),
            true,
          )}
          <div className="studio-actions">
            <Button
              onClick={() =>
                download(
                  `${plan.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "ste-design"}.ste-design.json`,
                  serializeDesignPlan(plan),
                  "application/json",
                )
              }
            >
              Download design file
            </Button>
            <Form.Input
              className="interactive-surface"
              label="Open design file"
              type="file"
              accept=".json,.ste-design.json,application/json"
              onChange={handleFile}
            />
            <Button variant="secondary" onClick={() => void makeLink()}>
              Copy visual link
            </Button>
            {shareLink && (
              <Form.TextArea
                className="interactive-surface"
                label="Visual link"
                readOnly
                value={shareLink}
              />
            )}
            <Button onClick={() => void capture()} disabled={busy}>
              Download preview image
            </Button>
            <Button onClick={() => void printBrief()} disabled={busy}>
              Print design preference brief / PDF
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                download(
                  `ste-technical-r${plan.revision}.json`,
                  JSON.stringify(
                    {
                      revision: plan.revision,
                      packages: plan.packages,
                      design: plan.design,
                    },
                    null,
                    2,
                  ),
                  "application/json",
                )
              }
            >
              Download technical appendix
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                download(
                  `ste-theme-r${plan.revision}.css`,
                  buildThemeExport({
                    name: palette?.name || plan.title,
                    preset: config.ui,
                    theme: config.theme,
                    mode: config.mode,
                    variables: palette?.variables || {},
                  }).css,
                  "text/css",
                )
              }
            >
              Download theme CSS
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                download(
                  `ste-markup-r${plan.revision}.html`,
                  configurationMarkup(config),
                  "text/html",
                )
              }
            >
              Download starter markup
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                clearVisualHistory();
                undo();
                inspect("style");
              }}
              disabled={!canUndo}
            >
              Undo
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setCompare(false);
                showTemplates(true);
              }}
            >
              Start over
            </Button>
          </div>
        </>
      )}
    </div>
  );
  return (
    <section
      className="unified-workbench studio-workbench"
      id="top"
      aria-label="Client design studio"
      aria-busy={!ready}
      data-choosing-template={Boolean(pickerMode)}
    >
      <ConsultationBridge />
      <header className="studio-intro">
        <div>
          <h1 id="lab-title" tabIndex={-1}>
            Website design studio
          </h1>
          <p>
            Personalize the preview. Compare directions. Save your plan for STE.
          </p>
        </div>
        <InterfaceRoot
          preset="minimal-saas"
          theme="midnight-gold"
          mode="dark"
          iconAssetBase={withBasePath("/vendor/ui-style-kit-icons/")}
          className="studio-plan-actions"
        >
          <div className="studio-meta">
            <strong>
              {config.ui.replaceAll("-", " ")} ·{" "}
              {config.theme.replaceAll("-", " ")}
            </strong>
            <span role="status">{saveStatus}</span>
            {ready && hasDraft && (
              <span
                className="ly-visually-hidden"
                role="status"
                aria-live="polite"
              >
                {
                  SCENARIOS.find((item) => item.id === plan.preview.scenario)
                    ?.label
                }{" "}
                selected.
              </span>
            )}
          </div>
          {ready && hasDraft && !pickerMode && (
            <Layout.Cluster gap={2} className="studio-entry-actions">
              <Button
                variant="secondary"
                aria-label="Change website type"
                onClick={() => showTemplates()}
              >
                Website type
              </Button>
              <Button
                ref={guideButton}
                variant="secondary"
                aria-expanded={guideOpen}
                aria-controls={guideOpen ? "studio-guide" : undefined}
                onClick={toggleGuide}
              >
                Guide
              </Button>
            </Layout.Cluster>
          )}
        </InterfaceRoot>
      </header>
      {ready && (
        <>
          {notice && (
            <p role="status" className="studio-notice">
              {notice}
            </p>
          )}
          {pickerMode ? (
            <InterfaceRoot
              preset="minimal-saas"
              theme="midnight-gold"
              mode="dark"
              iconAssetBase={withBasePath("/vendor/ui-style-kit-icons/")}
              className="studio-template-picker"
            >
              <WebsiteTemplateGallery
                plan={pickerMode === "new" ? undefined : plan}
                onChoose={completeTemplateChoice}
              />
              <Layout.Stack gap={3} className="studio-picker-recovery">
                {hasDraft && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      resume();
                      requestAnimationFrame(() =>
                        document.getElementById("lab-title")?.focus(),
                      );
                    }}
                  >
                    Continue your saved plan
                  </Button>
                )}
                <Form.Input
                  className="interactive-surface"
                  label="Open design file"
                  type="file"
                  accept=".json,.ste-design.json,application/json"
                  onChange={handleFile}
                />
                <p>
                  {pickerMode === "new"
                    ? "Your new plan is saved after you select a website type."
                    : "Changing type updates sample pages and arrangement. Your styling, project details, notes, and saved alternatives stay with the plan."}
                </p>
              </Layout.Stack>
            </InterfaceRoot>
          ) : (
            <>
              <InterfaceRoot
                preset="minimal-saas"
                theme="midnight-gold"
                mode="dark"
                iconAssetBase={withBasePath("/vendor/ui-style-kit-icons/")}
              >
                <Modal
                  open={galleryOpen}
                  onOpenChange={setGalleryOpen}
                  size="full"
                  title="Choose a visual style"
                  description="The same sample is rendered in every style. Choose one to see it in your website preview."
                >
                  {galleryOpen && (
                    <div className="studio-gallery">
                      {UI_PRESETS.map((item) => (
                        <div key={item.id} className="studio-gallery-card">
                          <div className="studio-gallery-image">
                            <PreviewFrame
                              thumbnail
                              readOnly
                              model={{
                                ...model,
                                specimen: true,
                                design: {
                                  ...design,
                                  palettes: {},
                                  configuration: {
                                    ...config,
                                    ui: item.id,
                                    theme: "native",
                                    mode: "light",
                                  },
                                },
                              }}
                              title={`${item.label} sample`}
                            />
                          </div>
                          <Button
                            variant="secondary"
                            onClick={() => {
                              configuration({ ui: item.id }, "style");
                              setGalleryOpen(false);
                            }}
                            aria-pressed={config.ui === item.id}
                            aria-label={`Use ${item.label} visual style`}
                          >
                            <strong>{item.label}</strong>
                            <span className="studio-style-description">
                              {STYLE_DETAILS[item.id].description}
                            </span>
                            <span
                              className="studio-gallery-swatches"
                              aria-label="Representative palette colors"
                            >
                              {STYLE_DETAILS[item.id].swatches.map((swatch) => (
                                <i
                                  key={swatch}
                                  className="studio-gallery-swatch"
                                  style={{ backgroundColor: swatch }}
                                />
                              ))}
                            </span>
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </Modal>
              </InterfaceRoot>
              {guideOpen && (
                <StudioGuide
                  onStep={({ group, field, control, tip }) => {
                    if (group === "Motion") setPlaybackTarget("motionEntrance");
                    setGuidedPanel((previous) => ({
                      group,
                      field,
                      sequence: (previous?.sequence ?? 0) + 1,
                    }));
                    setGuideTip({ control, tip });
                    setGuideOpen(false);
                  }}
                  onClose={() => {
                    setGuideOpen(false);
                    guideButton.current?.focus();
                  }}
                />
              )}
              <WorkbenchInspector
                controls={controls}
                guidedPanel={guidedPanel}
                expandedPlayback={expandedPlayback}
              >
                {(mobileSettings, activeGroup) => (
                  <>
                    <InterfaceRoot
                      preset="minimal-saas"
                      theme="midnight-gold"
                      mode="dark"
                      iconAssetBase={withBasePath(
                        "/vendor/ui-style-kit-icons/",
                      )}
                      className="studio-canvas"
                      ref={full}
                      role={expandedPlayback ? "region" : undefined}
                      aria-label={
                        expandedPlayback ? "Expanded playback" : undefined
                      }
                      onKeyDown={
                        expandedPlayback
                          ? (event) => {
                              if (event.key === "Escape") {
                                event.preventDefault();
                                closeExpandedPlayback();
                              }
                            }
                          : undefined
                      }
                    >
                      {showingWideSample && (
                        <div className="studio-wide-view">
                          <span>Wide sample (2048 px)</span>
                          <Button
                            ref={wideReturn}
                            variant="secondary"
                            size="sm"
                            disabled={busy}
                            onClick={returnToSelectedDevice}
                          >
                            Return to selected device
                          </Button>
                        </div>
                      )}
                      <div className="studio-toolbar">
                        {select(
                          "Sample page",
                          plan.preview.screen,
                          SCENARIOS.find(
                            (entry) => entry.id === plan.preview.scenario,
                          )!.screens.map((screen) => ({
                            value: screen,
                            label: studioScreenLabel(screen),
                          })),
                          (screen) => {
                            preview({ screen });
                            inspect("screen");
                          },
                          "studio-page-control",
                          "studio-sample-page",
                        )}
                        <div
                          className="studio-device-controls"
                          role="group"
                          aria-label="Preview viewport"
                        >
                          {(["fit", "desktop", "tablet", "phone"] as const).map(
                            (device) => (
                              <Button
                                key={device}
                                id={`studio-viewport-${device}`}
                                variant={
                                  plan.preview.device === device
                                    ? "primary"
                                    : "secondary"
                                }
                                aria-label={`${device[0].toUpperCase() + device.slice(1)} preview`}
                                aria-pressed={plan.preview.device === device}
                                onClick={() => {
                                  setWideSample(false);
                                  preview({ device });
                                  inspect("device");
                                }}
                              >
                                {device}
                              </Button>
                            ),
                          )}
                        </div>
                        {select(
                          "Device",
                          plan.preview.device,
                          ["fit", "desktop", "tablet", "phone"].map(
                            (device) => ({
                              value: device,
                              label: studioScreenLabel(device),
                            }),
                          ),
                          (value) => {
                            setWideSample(false);
                            preview({
                              device: value as DesignPlan["preview"]["device"],
                            });
                            inspect("device");
                          },
                          "studio-mobile-device",
                          "studio-device",
                        )}
                        <div className="studio-settings-slot">
                          {mobileSettings}
                        </div>
                        <div className="studio-fullscreen-slot">
                          <Button
                            ref={fullOpener}
                            variant="secondary"
                            size="sm"
                            aria-label={
                              fullscreen
                                ? "Exit fullscreen"
                                : "Fullscreen preview"
                            }
                            onClick={() => void toggleFull()}
                          >
                            {fullscreen ? "Exit fullscreen" : "Fullscreen"}
                          </Button>
                        </div>
                      </div>
                      {!expandedPlayback && activeGroup === "Motion" && (
                        <StudioMotionPlayback
                          target={playbackTarget}
                          onTarget={setPlaybackTarget}
                          lastPlayback={lastPlayback}
                          onPlay={(control) => {
                            completeGuideStep(control);
                            setPlaybackTarget(control);
                            setLastPlayback(control);
                            inspect(control, { play: true });
                          }}
                          onStop={() => frame.current?.stop()}
                          onExpand={
                            fullscreen ? undefined : openExpandedPlayback
                          }
                        />
                      )}
                      {expandedPlayback && (
                        <div className="studio-expanded-actions">
                          <Button onClick={playExpandedStagger}>
                            Replay stagger
                          </Button>
                          <Button
                            ref={expandedBack}
                            variant="secondary"
                            onClick={closeExpandedPlayback}
                          >
                            Back to settings
                          </Button>
                        </div>
                      )}
                      <PreviewFrame
                        key="working-sample"
                        ref={frame}
                        model={model}
                        beforeModel={beforeModel}
                        wideSample={showingWideSample}
                        expandedPlayback={expandedPlayback}
                        inspection={inspection}
                        onReturn={() => {
                          setInspection(undefined);
                          document
                            .getElementById("studio-sample-page")
                            ?.focus({ preventScroll: true });
                        }}
                        onScreenChange={(screen) => {
                          setInspection(undefined);
                          preview({ screen });
                        }}
                        onContrast={setContrast}
                        onReport={announce}
                      >
                        <span role="status" className="ly-visually-hidden">
                          {lastEdit?.summary}
                        </span>
                        {editReview}
                      </PreviewFrame>
                      {!expandedPlayback && guideTip && (
                        <div className="studio-guide-tip">
                          <p role="status">{guideTip.tip}</p>
                          <Button
                            variant="ghost"
                            onClick={() => {
                              setGuideTip(undefined);
                              guideButton.current?.focus();
                            }}
                          >
                            Dismiss tip
                          </Button>
                        </div>
                      )}
                      {!expandedPlayback && editHistory.edits.length > 0 && (
                        <div
                          className="studio-edit-history"
                          role="group"
                          aria-label="Visual edit history"
                        >
                          <div className="studio-last-edit-actions">
                            <Button
                              variant="secondary"
                              aria-label="Undo visual edit"
                              aria-disabled={busy || editHistory.applied === 0}
                              onClick={() => stepVisualHistory("undo")}
                            >
                              Undo
                            </Button>
                            <Button
                              variant="secondary"
                              aria-label="Redo visual edit"
                              aria-disabled={
                                busy ||
                                editHistory.applied === editHistory.edits.length
                              }
                              onClick={() => stepVisualHistory("redo")}
                            >
                              Redo
                            </Button>
                          </div>
                          <details>
                            <summary>Recent edits</summary>
                            <ol>
                              {editHistory.edits.map((edit, index) => (
                                <li key={edit.before.revision}>
                                  {edit.summary}
                                  {index >= editHistory.applied && " Undone."}
                                </li>
                              ))}
                            </ol>
                          </details>
                        </div>
                      )}
                      <p className="studio-canvas-help">
                        Interactive sample. Nothing sends messages, places
                        orders, books appointments, or approves a design.
                      </p>
                    </InterfaceRoot>
                    {compare && plan.alternatives.A && plan.alternatives.B && (
                      <div className="studio-compare-canvas">
                        <h2>Compare options on the same screen and device</h2>
                        <div className="studio-compare-grid">
                          {(["A", "B"] as const).map((key) => (
                            <section key={key}>
                              <h3>{plan.alternatives[key]!.name}</h3>
                              <PreviewFrame
                                readOnly
                                model={{
                                  ...model,
                                  design: plan.alternatives[key]!.design,
                                }}
                                title={`Option ${key} preview`}
                              />
                            </section>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </WorkbenchInspector>
              <section
                className="studio-brief"
                aria-label="Design preference brief"
              >
                <h1>Design preference brief</h1>
                <p>
                  {brief.title} · Revision {brief.revision} ·{" "}
                  {new Date(brief.updatedAt).toLocaleDateString()}
                </p>
                <p>
                  Business: {brief.project.name || "To discuss"} · Purpose:{" "}
                  {brief.project.purpose || "To discuss"} · Audience:{" "}
                  {brief.project.audience || "To discuss"}
                </p>
                <p>
                  Main visitor action: {brief.project.action || "To discuss"}
                </p>
                <p>
                  Preview headline: {brief.project.headline || "To discuss"}
                </p>
                {briefImage && (
                  <Image
                    unoptimized
                    src={briefImage}
                    alt="Representative website preview"
                    width={1200}
                    height={900}
                  />
                )}
                <h2>Selected direction</h2>
                <p>
                  Preferred option:{" "}
                  {brief.favorite
                    ? brief.alternatives[brief.favorite]?.name
                    : "Current working design"}
                </p>
                <p>
                  {brief.design.configuration.ui} ·{" "}
                  {brief.design.configuration.theme} ·{" "}
                  {brief.design.configuration.mode} ·{" "}
                  {brief.design.configuration.recipe} · {brief.design.wrapper}{" "}
                  width
                </p>
                <p>
                  Preview:{" "}
                  {
                    SCENARIOS.find((item) => item.id === brief.preview.scenario)
                      ?.label
                  }{" "}
                  · {brief.preview.screen} · {brief.preview.device}
                </p>
                <p>
                  Spacing:{" "}
                  {
                    (
                      {
                        compact: "Compact",
                        normal: "Comfortable",
                        spacious: "Spacious",
                      } as const
                    )[brief.design.configuration.density ?? "normal"]
                  }{" "}
                  · Layout style: {brief.design.configuration.layout}
                </p>
                <p>
                  Display preferences: {brief.design.modePreferences.join(", ")}
                </p>
                <p>
                  Hover and click effects: {brief.design.intensity} · Elevation:{" "}
                  {brief.design.level === "mixed"
                    ? "All three levels"
                    : `Level ${brief.design.level}`}
                </p>
                <p>
                  Animation: {brief.design.motion.enabled ? "Enabled" : "None"}{" "}
                  · {brief.design.motion.entrance} entrance /{" "}
                  {brief.design.motion.exit} exit ·{" "}
                  {brief.design.motion.direction} ·{" "}
                  {brief.design.motion.duration} ms · Delay{" "}
                  {brief.design.motion.delay} ms · Stagger{" "}
                  {brief.design.motion.interval} ms ·{" "}
                  {brief.design.motion.easing}
                </p>
                <p>
                  Icons:{" "}
                  {brief.design.iconPack === "auto"
                    ? "Follow visual style"
                    : brief.design.iconPack}{" "}
                  · {brief.design.iconVariant}
                </p>
                <h2>Custom colors</h2>
                {Object.keys(brief.design.palettes).length ? (
                  <ul>
                    {Object.entries(brief.design.palettes).map(
                      ([scope, palette]) => (
                        <li key={scope}>
                          {palette.name} ({scope}):{" "}
                          {Object.entries(palette.variables)
                            .map(
                              ([token, value]) =>
                                `${token.replace(/^--/, "").replace(/-rgb$/, "")}: ${colorToHex(value)}`,
                            )
                            .join(", ") || "No color overrides"}
                        </li>
                      ),
                    )}
                  </ul>
                ) : (
                  <p>Selected palette colors, with no custom overrides.</p>
                )}
                <h2>Consultation notes</h2>
                <p>Likes: {brief.notes.likes || "—"}</p>
                <p>Changes: {brief.notes.dislikes || "—"}</p>
                <p>Rationale: {brief.notes.rationale || "—"}</p>
                <p>Requests: {brief.notes.requests || "—"}</p>
                <p>Open decisions: {brief.notes.decisions || "—"}</p>
                <h2>Alternatives</h2>
                <p>
                  {Object.entries(brief.alternatives)
                    .map(([key, value]) => `${key}: ${value.name}`)
                    .join(" · ") || "None saved"}
                </p>
                <h2>Technical appendix</h2>
                <h3>Compatibility</h3>
                <p>
                  Design schema {brief.schemaVersion} · Renderer{" "}
                  {brief.rendererVersion}
                </p>
                <ul>
                  {Object.entries(brief.packages).map(([name, version]) => (
                    <li key={name}>
                      {name} {version}
                    </li>
                  ))}
                </ul>
                <pre>{JSON.stringify(brief, null, 2)}</pre>
              </section>
            </>
          )}
        </>
      )}
    </section>
  );
}
