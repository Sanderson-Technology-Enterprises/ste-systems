"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Button } from "@sanderson-technology-enterprises/ste-usk-react";
import {
  isPreviewMessage,
  previewMessage,
  type PreviewCommand,
  type PreviewRenderModel,
} from "../../lib/preview-protocol";
import { withBasePath } from "../../lib/site";
import type { ContrastCheck } from "../../lib/contrast";
import {
  studioScreenLabel,
  type StudioInspection,
} from "../../lib/studio-controls";

/** Operations exposed to the editor while the frame owns the rendered document. */
export interface PreviewFrameHandle {
  capture: () => Promise<{ dataUrl: string; revision: number }>;
  stop: () => void;
  getRoot: () => HTMLElement | null;
}

const WIDE_SAMPLE_WIDTH = 2048;

/** Hosts the responsive sample, with editor feedback directly after the live viewport. */
export const PreviewFrame = forwardRef<
  PreviewFrameHandle,
  {
    model: PreviewRenderModel;
    beforeModel?: PreviewRenderModel;
    title?: string;
    thumbnail?: boolean;
    thumbnailKind?: "style" | "template";
    readOnly?: boolean;
    wideSample?: boolean;
    expandedPlayback?: boolean;
    inspection?: StudioInspection;
    children?: ReactNode;
    onReturn?: () => void;
    onReport?: (message: string) => void;
    onScreenChange?: (screen: string) => void;
    onContrast?: (checks: ContrastCheck[]) => void;
  }
>(function PreviewFrame(
  {
    model,
    beforeModel,
    title = "Website design preview",
    thumbnail = false,
    thumbnailKind = "style",
    readOnly = false,
    wideSample = false,
    expandedPlayback = false,
    inspection,
    children,
    onReturn,
    onReport,
    onScreenChange,
    onContrast,
  },
  ref,
) {
  const iframe = useRef<HTMLIFrameElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [wideBox, setWideBox] = useState<{ scale: number; height: number }>();
  const [ready, setReady] = useState(false);
  const [painted, setPainted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [frameAttempt, setFrameAttempt] = useState(0);
  const [feedback, setFeedback] = useState<{
    message: string;
    screen?: string;
  }>();
  const liveRequest = useRef("");
  // Captures always use the working design. The visible comparison belongs to this frame only.
  const latest = useRef(model);
  latest.current = model;
  const displayed = beforeModel ?? model;
  const latestDisplayed = useRef(displayed);
  latestDisplayed.current = displayed;
  const latestInspection = useRef(inspection);
  latestInspection.current = inspection;
  const report = useRef(onReport);
  report.current = onReport;
  const screenChange = useRef(onScreenChange);
  screenChange.current = onScreenChange;
  const contrast = useRef(onContrast);
  contrast.current = onContrast;
  // Correlation is scoped to this frame and its pending map; no secure-origin API is needed.
  const requestSequence = useRef(0);
  const pending = useRef(
    new Map<
      string,
      {
        resolve: (data: Record<string, unknown>) => void;
        reject: (error: Error) => void;
        timer: ReturnType<typeof setTimeout>;
      }
    >(),
  );
  const send = useCallback(
    (kind: PreviewCommand, fields: Record<string, unknown> = {}) =>
      iframe.current?.contentWindow?.postMessage(
        previewMessage(kind, fields),
        location.origin,
      ),
    [],
  );
  const request = useCallback(
    (kind: "capture" | "render", fields: Record<string, unknown>) =>
      new Promise<Record<string, unknown>>((resolve, reject) => {
        const requestId = `preview-${++requestSequence.current}`;
        const timer = setTimeout(() => {
          pending.current.delete(requestId);
          reject(
            new Error(
              "Preview did not respond. Reopen the preview and try again.",
            ),
          );
        }, 20000);
        pending.current.set(requestId, { resolve, reject, timer });
        send(kind, { ...fields, requestId });
      }),
    [send],
  );
  const present = useCallback(
    (next: PreviewRenderModel, intent?: StudioInspection) => {
      liveRequest.current = `preview-${++requestSequence.current}`;
      send("render", {
        model: next,
        inspection: intent,
        requestId: liveRequest.current,
        interactive: !thumbnail && !readOnly,
      });
    },
    [readOnly, send, thumbnail],
  );
  useEffect(() => {
    const requests = pending.current;
    const receive = (event: MessageEvent) => {
      if (
        event.origin !== location.origin ||
        event.source !== iframe.current?.contentWindow ||
        !isPreviewMessage(event.data)
      )
        return;
      const data = event.data;
      if (data.kind === "ready") setReady(true);
      if (data.requestId === liveRequest.current) {
        if (data.kind === "rendered") {
          setPainted(true);
          setFailed(false);
          if (typeof data.message === "string") {
            setFeedback({
              message: data.message,
              screen: typeof data.screen === "string" ? data.screen : undefined,
            });
            const frameBounds = iframe.current?.getBoundingClientRect();
            const visible = viewport.current?.getBoundingClientRect();
            if (frameBounds && visible && typeof data.targetX === "number") {
              const workspace = viewport.current?.closest<HTMLElement>(
                '[data-mobile-inspector="true"]',
              );
              const headerInset = parseFloat(
                getComputedStyle(document.documentElement)
                  .scrollPaddingBlockStart,
              );
              if (workspace && frameBounds.top < headerInset) {
                workspace.scrollIntoView({
                  block: "start",
                  behavior: "instant",
                });
              }
              const frameWidth =
                iframe.current?.contentWindow?.innerWidth || frameBounds.width;
              const targetX =
                frameBounds.left +
                data.targetX * (frameBounds.width / frameWidth);
              if (targetX < visible.left || targetX > visible.right - 24)
                viewport.current?.scrollBy({
                  left: targetX - visible.left - 12,
                  behavior: "instant",
                });
            }
          } else setFeedback(undefined);
        }
        if (data.kind === "status" && typeof data.message === "string") {
          const message = data.message;
          setFeedback((current) => ({ ...current, message }));
        }
        if (data.kind === "error" && typeof data.message === "string") {
          const message = data.message;
          setFeedback((current) => ({ ...current, message }));
          if (data.stage === "render") setFailed(true);
        }
      }
      if (data.kind === "screen" && typeof data.screen === "string")
        screenChange.current?.(data.screen);
      if (data.kind === "contrast" && Array.isArray(data.checks))
        contrast.current?.(data.checks as ContrastCheck[]);
      if (typeof data.requestId === "string") {
        const operation = requests.get(data.requestId);
        if (operation) {
          clearTimeout(operation.timer);
          requests.delete(data.requestId);
          if (data.kind === "error")
            operation.reject(new Error(String(data.message)));
          else operation.resolve(data);
        }
      }
      if (
        data.kind === "error" &&
        data.requestId === liveRequest.current &&
        typeof data.message === "string"
      )
        report.current?.(data.message);
    };
    addEventListener("message", receive);
    return () => {
      removeEventListener("message", receive);
      for (const p of requests.values()) {
        clearTimeout(p.timer);
        p.reject(new Error("Preview closed."));
      }
      requests.clear();
    };
  }, [send]);
  useEffect(() => {
    if (ready) present(displayed, inspection);
  }, [ready, displayed, inspection, present]);
  useEffect(() => {
    if (ready || failed) return;
    // Either realm may hydrate first. Retry the idempotent hello until both listeners exist.
    const timer = setInterval(() => send("hello"), 250);
    send("hello");
    return () => clearInterval(timer);
  }, [ready, failed, send, frameAttempt]);
  useEffect(() => {
    if (painted || thumbnail || readOnly) return;
    const timer = setTimeout(() => setFailed(true), 12000);
    return () => clearTimeout(timer);
  }, [painted, thumbnail, readOnly, frameAttempt]);
  useEffect(() => {
    const node = viewport.current;
    if (!wideSample || !node) return;
    // Scale the view while leaving the iframe's responsive width at 2048 pixels.
    const observer = new ResizeObserver(([entry]) => {
      // A binary step keeps the scaled width on a whole pixel in the iframe.
      const scale = Math.min(
        1,
        Math.floor((entry.contentRect.width / WIDE_SAMPLE_WIDTH) * 128) / 128,
      );
      if (scale > 0) {
        const height = Math.ceil(entry.contentRect.height / scale);
        setWideBox((previous) =>
          previous?.scale === scale && previous.height === height
            ? previous
            : { scale, height },
        );
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [wideSample]);
  useImperativeHandle(
    ref,
    () => ({
      capture: async () => {
        if (!ready)
          throw new Error(
            "The preview is still opening. Try again in a moment.",
          );
        const render = await request("render", {
          model: structuredClone(latest.current),
        });
        try {
          const result = await request("capture", {
            revision: render.revision,
            renderId: render.requestId,
          });
          return {
            dataUrl: String(result.dataUrl),
            revision: Number(result.revision),
          };
        } finally {
          const intent = latestInspection.current;
          present(
            latestDisplayed.current,
            intent && { ...intent, play: false, suppressAutoMotion: true },
          );
        }
      },
      stop: () => send("stop", { requestId: liveRequest.current }),
      getRoot: () =>
        iframe.current?.contentDocument?.querySelector<HTMLElement>(
          "[data-scenario-root]",
        ) ?? null,
    }),
    [ready, request, send, present],
  );
  const livePreview = !thumbnail && !readOnly;
  const opening = livePreview && !painted && !failed;
  const showRetry = livePreview && failed;
  const width = thumbnail
    ? thumbnailKind === "template"
      ? 960
      : 480
    : expandedPlayback
      ? undefined
      : wideSample
        ? WIDE_SAMPLE_WIDTH
        : { desktop: 1280, tablet: 768, phone: 390, fit: undefined }[
            model.preview.device
          ];
  return (
    <>
      <div
        ref={viewport}
        data-preview-opening={opening || showRetry ? "" : undefined}
        className={
          thumbnail
            ? `studio-thumbnail-viewport${thumbnailKind === "template" ? " studio-template-thumbnail" : ""}`
            : "studio-frame-viewport"
        }
      >
        {opening && (
          <p className="studio-preview-opening" role="status">
            Opening preview…
          </p>
        )}
        {showRetry && (
          <div className="studio-preview-opening studio-preview-retry">
            <p role="status">The preview could not load.</p>
            <Button
              variant="secondary"
              onClick={() => {
                setFailed(false);
                setPainted(false);
                setReady(false);
                setFeedback(undefined);
                setFrameAttempt((attempt) => attempt + 1);
              }}
            >
              Retry preview
            </Button>
          </div>
        )}
        <iframe
          key={frameAttempt}
          ref={iframe}
          src={withBasePath("/studio-preview/")}
          title={title}
          loading={thumbnail ? "lazy" : "eager"}
          tabIndex={thumbnail || readOnly ? -1 : undefined}
          aria-hidden={thumbnail || undefined}
          inert={thumbnail || readOnly || opening || failed}
          className={
            thumbnail ? "studio-thumbnail-frame" : "studio-preview-frame"
          }
          style={
            wideSample
              ? {
                  width,
                  zoom: wideBox?.scale ?? 0.5,
                  height: wideBox?.height ?? 1000,
                }
              : width
                ? {
                    width,
                    ...(thumbnail && thumbnailKind === "template"
                      ? { height: 640 }
                      : {}),
                  }
                : undefined
          }
          onLoad={() => send("hello")}
        />
      </div>
      {children}
      {livePreview && !failed && (
        <div className="studio-preview-feedback">
          <span role="status">{feedback?.message}</span>
          {feedback?.screen &&
            feedback.screen !== model.preview.screen &&
            onReturn && (
              <Button variant="secondary" onClick={onReturn}>
                Return to {studioScreenLabel(model.preview.screen)}
              </Button>
            )}
        </div>
      )}
    </>
  );
});
