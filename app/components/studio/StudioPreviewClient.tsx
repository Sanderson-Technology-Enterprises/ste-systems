"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  InterfaceRoot,
  Layout,
} from "@sanderson-technology-enterprises/ste-usk-react";
import {
  cancel,
  enter,
  exit,
  stagger,
} from "@sanderson-technology-enterprises/motion-style-css";
import {
  isPreviewMessage,
  previewMessage,
  validatePreviewModel,
  type PreviewEvent,
  type PreviewRenderModel,
} from "../../lib/preview-protocol";
import { interactionIntensity } from "../../lib/playground-options";
import { resolveMotionSettings } from "../../lib/motion-settings";
import {
  readStudioInspection,
  studioEffect,
  type StudioInspection,
  type StudioMotionTest,
} from "../../lib/studio-controls";
import { withBasePath } from "../../lib/site";
import { measureContrast } from "../../lib/contrast";
import { SHARED_COLOR_ROLES } from "../CustomThemeEditor";
import { ScenarioRenderer } from "./ScenarioRenderer";
import { MotionPreferences } from "../MotionPreferences";
import {
  TemplatePaletteSample,
  templateColor,
} from "./scenarios/TemplatePaletteSample";

/** A validated snapshot and any temporary instruction scoped to its render request. */
interface FrameRender {
  id: string;
  model: PreviewRenderModel;
  inspection?: StudioInspection;
  interactive: boolean;
}

const MOTION_LABELS: Record<StudioMotionTest, string> = {
  entrance: "Entrance",
  exit: "Exit",
  stagger: "Stagger",
  change: "Design-change transition",
};

/** Scroll the sample's document without moving focus or scrolling the editor. */
function reveal(target: HTMLElement) {
  const bounds = target.getBoundingClientRect();
  if (bounds.top < 8 || bounds.bottom > innerHeight - 8)
    window.scrollTo({ top: scrollY + bounds.top - 12, behavior: "instant" });
  target.setAttribute("data-preview-highlight", "");
  return Math.max(0, bounds.left);
}

/** Fit the real collection into the larger preview while retaining its item arrangement. */
function fitStaggerCollection(target: HTMLElement) {
  const items = Array.from(
    target.querySelectorAll<HTMLElement>("[data-motion-item]"),
  );
  const scrollers = new Map<HTMLElement, { left: number; top: number }>();
  for (const item of items) {
    for (
      let wrapper = item.parentElement;
      wrapper && wrapper !== target;
      wrapper = wrapper.parentElement
    ) {
      if (scrollers.has(wrapper)) continue;
      const style = getComputedStyle(wrapper);
      const clipsInline =
        style.overflowX !== "visible" &&
        wrapper.scrollWidth > wrapper.clientWidth;
      const clipsBlock =
        style.overflowY !== "visible" &&
        wrapper.scrollHeight > wrapper.clientHeight;
      if (clipsInline || clipsBlock) {
        scrollers.set(wrapper, {
          left: wrapper.scrollLeft,
          top: wrapper.scrollTop,
        });
        wrapper.setAttribute("data-preview-stagger-unclip", "");
      }
    }
  }

  const fit = () => {
    target.removeAttribute("data-preview-stagger-fit");
    const section = target.getBoundingClientRect();
    const bounds = [
      section,
      ...items.map((item) => item.getBoundingClientRect()),
    ];
    const left = Math.min(...bounds.map((box) => box.left));
    const top = Math.min(...bounds.map((box) => box.top));
    const width = Math.max(
      1,
      Math.max(...bounds.map((box) => box.right)) - left,
    );
    const height = Math.max(
      1,
      Math.max(...bounds.map((box) => box.bottom)) - top,
    );
    const availableWidth = document.documentElement.clientWidth;
    const scale = Math.min(
      1,
      Math.max(1, availableWidth - 24) / width,
      Math.max(1, innerHeight - 24) / height,
    );
    const inlineOffset =
      (availableWidth - width * scale) / 2 -
      section.left -
      (left - section.left) * scale;
    target.style.setProperty("--studio-stagger-scale", String(scale));
    target.style.setProperty("--studio-stagger-offset", `${inlineOffset}px`);
    target.setAttribute("data-preview-stagger-fit", "");
    window.scrollTo({
      top: scrollY + section.top + (top - section.top) * scale - 12,
      behavior: "instant",
    });
  };

  fit();
  window.addEventListener("resize", fit);
  return () => {
    window.removeEventListener("resize", fit);
    target.removeAttribute("data-preview-stagger-fit");
    target.style.removeProperty("--studio-stagger-scale");
    target.style.removeProperty("--studio-stagger-offset");
    for (const [wrapper, scroll] of scrollers) {
      wrapper.removeAttribute("data-preview-stagger-unclip");
      wrapper.scrollTo({ ...scroll, behavior: "instant" });
    }
  };
}

/** Use stable template landmarks and the existing headings in compatibility examples. */
function targetIn(root: HTMLElement, target: string) {
  if (target === "primitive") {
    const landmark = root.querySelector<HTMLElement>(
      "[data-structural-preview]",
    );
    if (landmark) return landmark;
  }
  const common: Record<string, string> = {
    headline: "h1, h2",
    action: "main button, main a, form button, button",
    layout: "main, [data-layout-recipe]",
    primitive: "[data-active-primitive], [data-layout-recipe]",
    list: "[data-motion-item]",
    surface: ".usk-card, [data-surface-level]",
    icon: "usk-icon",
    brand: "header, strong",
  };
  return (
    root.querySelector<HTMLElement>('[data-preview-target="' + target + '"]') ??
    (target === "page"
      ? root
      : root.querySelector<HTMLElement>(
          common[target] || '[data-preview-target="' + target + '"]',
        ))
  );
}

/** Capture only a painted design, waiting for the public icon load contract. */
async function capturePreview(root: HTMLElement) {
  await document.fonts.ready;
  const icons = Array.from(root.querySelectorAll("usk-icon"));
  await Promise.all(
    icons.map(
      (icon) =>
        new Promise<void>((resolve) => {
          if (icon.shadowRoot?.querySelector("svg")) return resolve();
          const controller = new AbortController();
          const done = () => {
            clearTimeout(timer);
            controller.abort();
            resolve();
          };
          const timer = setTimeout(done, 3000);
          for (const name of ["usk-icon-load", "usk-icon-error"])
            icon.addEventListener(name, done, {
              once: true,
              signal: controller.signal,
            });
        }),
    ),
  );
  if (icons.some((icon) => !icon.shadowRoot?.querySelector("svg")))
    throw new Error(
      "An icon could not load. Wait for the artwork, then capture again.",
    );
  const { domToPng } = await import("modern-screenshot");
  return domToPng(root, {
    scale: 1,
    backgroundColor: getComputedStyle(root).backgroundColor,
  });
}

/** Owns the isolated renderer, preview highlights, and Motion Style CSS playback. */
export function StudioPreviewClient() {
  const [frame, setFrame] = useState<FrameRender>();
  const [testMode, setTestMode] = useState<{
    id: string;
    mode: "dark" | "light";
  }>();
  const latest = useRef<FrameRender>(undefined);
  const root = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const playback = useRef(0);
  const played = useRef<number>(0);
  const revealed = useRef<number>(0);
  const previousDesign = useRef("");
  const animated = useRef<HTMLElement[]>([]);
  const reply = useCallback(
    (kind: PreviewEvent, fields: Record<string, unknown> = {}) => {
      if (window.parent !== window)
        window.parent.postMessage(
          previewMessage(kind, fields),
          location.origin,
        );
    },
    [],
  );

  /** Clear the previous animation's state even when it ended in an exit. */
  const resetPlayback = useCallback(() => {
    playback.current++;
    for (const node of animated.current) {
      cancel(node);
      node.removeAttribute("data-ms-exited");
    }
    animated.current = [];
  }, []);

  useEffect(() => {
    const receive = async (event: MessageEvent) => {
      if (
        event.source !== window.parent ||
        event.origin !== location.origin ||
        !isPreviewMessage(event.data)
      )
        return;
      const data = event.data;
      try {
        if (data.kind === "hello") reply("ready");
        if (data.kind === "render" && typeof data.requestId === "string") {
          const next: FrameRender = {
            id: data.requestId,
            model: validatePreviewModel(data.model as PreviewRenderModel),
            inspection: readStudioInspection(data.inspection),
            interactive: data.interactive === true,
          };
          resetPlayback();
          setTestMode(undefined);
          latest.current = next;
          setFrame(next);
        }
        if (data.kind === "stop" && data.requestId === latest.current?.id) {
          resetPlayback();
          if (latest.current?.inspection)
            played.current = latest.current.inspection.sequence;
          setTestMode(undefined);
          root.current
            ?.querySelector("[data-preview-hover]")
            ?.removeAttribute("data-preview-hover");
          reply("status", {
            requestId: data.requestId,
            message: "Preview restored.",
          });
        }
        if (data.kind === "capture") {
          if (
            !root.current ||
            data.renderId !== latest.current?.id ||
            data.revision !== latest.current?.model.revision
          )
            throw new Error(
              "Preview revision changed. Capture the current design again.",
            );
          const dataUrl = await capturePreview(root.current);
          if (data.renderId !== latest.current?.id)
            throw new Error("Design changed during capture. Try again.");
          reply("image", {
            requestId: data.requestId,
            dataUrl,
            revision: data.revision,
          });
        }
      } catch (error) {
        reply("error", {
          requestId: data.requestId,
          stage: data.kind,
          message:
            error instanceof Error
              ? error.message
              : "The preview could not complete this action.",
        });
      }
    };
    addEventListener("message", receive);
    reply("ready");
    return () => {
      removeEventListener("message", receive);
      resetPlayback();
    };
  }, [reply, resetPlayback]);

  useEffect(() => {
    if (!frame) return;
    const { id, model, inspection, interactive } = frame;
    let restoreCollection: (() => void) | undefined;
    const painting = requestAnimationFrame(() => {
      const preview = root.current;
      if (!preview || latest.current?.id !== id) return;
      const oldTarget = preview.querySelector("[data-preview-highlight]");
      oldTarget?.removeAttribute("data-preview-highlight");
      preview
        .querySelector("[data-preview-hover]")
        ?.removeAttribute("data-preview-hover");

      const effect =
        inspection &&
        studioEffect(
          inspection.control,
          model.preview.scenario,
          model.preview.screen,
          model.design.primitive.primitive,
          inspection.comparisonScreen,
        );
      const target = effect && targetIn(preview, effect.target);
      let targetX: number | undefined;
      if (target && inspection) {
        if (inspection.fitStagger)
          restoreCollection = fitStaggerCollection(target);
        if (revealed.current !== inspection.sequence || target !== oldTarget) {
          targetX = reveal(target);
          revealed.current = inspection.sequence;
        } else target.setAttribute("data-preview-highlight", "");
      }
      reply("rendered", {
        requestId: id,
        revision: model.revision,
        targetX,
        screen: effect?.screen,
        message:
          effect &&
          (target
            ? "Showing " + effect.label + "."
            : effect.label + " is unavailable on this sample page."),
      });
      if (interactive) reply("contrast", { checks: measureContrast(preview) });

      const designKey = JSON.stringify(model.design);
      const changed =
        previousDesign.current !== "" && previousDesign.current !== designKey;
      if (interactive) previousDesign.current = designKey;

      const requested =
        inspection?.play && inspection.sequence !== played.current;
      const interactiveHover =
        requested && inspection.control === "hover" && target;
      if (interactiveHover) {
        played.current = inspection.sequence;
        target.setAttribute("data-preview-hover", "");
        reply("status", {
          requestId: id,
          message: "Showing hover lift on the sample action.",
        });
        return;
      }

      const motion = requested ? effect?.motion : undefined;
      if (motion && inspection) played.current = inspection.sequence;
      const auto =
        interactive &&
        changed &&
        inspection &&
        !inspection.play &&
        !inspection.suppressAutoMotion &&
        model.design.motion.animateConfigurationChanges &&
        model.design.motion.enabled;
      if (!motion && !auto) return;

      const move = async () => {
        const motionTarget =
          motion && motion !== "change" ? target : shell.current;
        if (!motionTarget) {
          reply("status", {
            requestId: id,
            message: "There is no matching animation target on this page.",
          });
          return;
        }
        const settings = model.design.motion;
        if (
          !settings.enabled ||
          matchMedia("(prefers-reduced-motion: reduce)").matches ||
          settings.duration === 0
        ) {
          if (motion)
            reply("status", {
              requestId: id,
              message: !settings.enabled
                ? "Motion is off. The preview remains still."
                : settings.duration === 0
                  ? "Duration is 0 ms. The preview changes instantly."
                  : "Reduced motion is on. The preview remains still.",
            });
          return;
        }
        const operation = ++playback.current;
        const options = resolveMotionSettings(settings);
        const phase = motion === "exit" ? options.out : options.in;
        const items =
          motion === "stagger"
            ? Array.from(
                motionTarget.querySelectorAll<HTMLElement>(
                  "[data-motion-item]",
                ),
              )
            : [motionTarget];
        if (motion === "stagger" && items.length < 2) {
          reply("status", {
            requestId: id,
            message:
              "Stagger needs two or more sample items. Clear the sample filters and retry.",
          });
          return;
        }
        if (
          motion === "stagger" &&
          phase.delay + (items.length - 1) * options.interval > 60000
        ) {
          reply("status", {
            requestId: id,
            message:
              "Lower the delay or stagger interval so each item starts within 60 seconds.",
          });
          return;
        }
        animated.current = items;
        if (motion)
          reply("status", {
            requestId: id,
            message:
              "Playing " +
              MOTION_LABELS[motion].toLowerCase() +
              " · " +
              phase.preset +
              " · " +
              phase.duration +
              " ms duration · " +
              phase.delay +
              " ms delay" +
              (motion === "stagger"
                ? " · " + options.interval + " ms between items"
                : "") +
              ".",
          });
        try {
          if (motion === "change") {
            setTestMode({
              id,
              mode:
                model.design.configuration.mode === "dark" ? "light" : "dark",
            });
            await new Promise<void>((resolve) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => resolve()),
              ),
            );
          }
          if (operation !== playback.current) return;
          if (motion === "stagger")
            await stagger(items, { ...phase, interval: options.interval });
          else if (motion === "exit") await exit(motionTarget, phase);
          else await enter(motionTarget, phase);
          if (operation !== playback.current) return;
          resetPlayback();
          setTestMode(undefined);
          if (motion)
            reply("status", {
              requestId: id,
              message: MOTION_LABELS[motion] + " finished.",
            });
        } catch (error) {
          if (operation !== playback.current) return;
          resetPlayback();
          setTestMode(undefined);
          reply("status", {
            requestId: id,
            message:
              error instanceof Error
                ? error.message
                : "Playback could not start.",
          });
        }
      };
      void move();
    });
    return () => {
      cancelAnimationFrame(painting);
      restoreCollection?.();
    };
  }, [frame, reply, resetPlayback]);

  if (!frame) return <p className="ly-pad-4">Opening design preview…</p>;
  const { model, inspection } = frame;
  const effect =
    inspection &&
    studioEffect(
      inspection.control,
      model.preview.scenario,
      model.preview.screen,
      model.design.primitive.primitive,
      inspection.comparisonScreen,
    );
  const displayModel =
    effect?.screen && effect.screen !== model.preview.screen
      ? { ...model, preview: { ...model.preview, screen: effect.screen } }
      : model;
  const c = model.design.configuration;
  const mode = testMode?.id === frame.id ? testMode.mode : c.mode;
  const scope = c.ui + ":" + c.theme + ":" + mode;
  const variables = model.design.palettes[scope]?.variables;
  const hasBackground =
    variables &&
    Object.keys(variables).some((token) => token.endsWith("-bg-rgb"));
  const style = {
    ...(c.theme === "native"
      ? Object.fromEntries(
          SHARED_COLOR_ROLES.map((role) => [
            "--usk-" + role + "-rgb",
            "initial",
          ]),
        )
      : {}),
    // The icon package supplies theme maps for named palettes. Native styles
    // supply their existing public colors to the same icon paint hooks.
    ...(c.theme === "native"
      ? {
          "--usi-ink": "currentColor",
          "--usi-primary-ink": templateColor(model, "primary"),
          "--usi-secondary-ink": templateColor(model, "secondary"),
          "--usi-accent-ink": templateColor(model, "accent"),
        }
      : {}),
    ...variables,
    ...(hasBackground || effect?.role === "bg"
      ? { backgroundColor: templateColor(model, "bg") }
      : {}),
    ...interactionIntensity(model.design.intensity),
  } as CSSProperties;
  const inspectState = (target: EventTarget, state: string) => {
    if (!frame.interactive) return;
    const element = (target as HTMLElement).closest<HTMLElement>(
      "button,input,select,a",
    );
    if (element)
      requestAnimationFrame(() => {
        if (root.current)
          reply("contrast", {
            checks: measureContrast(root.current, state, element),
          });
      });
  };
  return (
    <MotionPreferences value={model.design.motion}>
      <InterfaceRoot
        ref={root}
        preset={c.ui}
        theme={c.theme === "native" ? undefined : c.theme}
        mode={mode}
        layout={c.layout}
        density={c.density}
        iconAssetBase={withBasePath("/vendor/ui-style-kit-icons/")}
        style={style}
        className="studio-render-root"
        data-palette-color={effect?.role === "bg" ? "bg" : undefined}
        data-scenario-root
        data-website-type={model.preview.scenario}
        onPointerOver={(event) => inspectState(event.target, "hover")}
        onPointerDown={(event) => inspectState(event.target, "pressed")}
        onFocus={(event) => inspectState(event.target, "focus")}
      >
        <div ref={shell} data-preview-motion className="ly-pad-4">
          <Layout.Wrapper
            measure={model.design.wrapper}
            data-preview-target="wrapper"
          >
            <ScenarioRenderer
              key={model.preview.scenario}
              model={displayModel}
              navigate={(screen) => reply("screen", { screen })}
              paletteSample={
                effect?.role && effect.target === "palette-sample" ? (
                  <TemplatePaletteSample
                    key={effect.role}
                    model={displayModel}
                    role={effect.role}
                  />
                ) : undefined
              }
            />
          </Layout.Wrapper>
        </div>
      </InterfaceRoot>
    </MotionPreferences>
  );
}
