"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Badge,
  Button,
  Icon,
  Layout,
  type IconName,
} from "@sanderson-technology-enterprises/ste-usk-react";
import { SCENARIOS } from "../../../data/studio-scenarios";
import { recipeAreas } from "../../../lib/playground-options";
import type { TemplateLandmark } from "../../../lib/studio-controls";
import type { PreviewRenderModel } from "../../../lib/preview-protocol";

export interface ScenarioProps {
  model: PreviewRenderModel;
  navigate: (screen: string) => void;
  paletteSample?: ReactNode;
}

/** Maps public elevation preferences into domain panels without owning their paint. */
export function scenarioLevel(model: PreviewRenderModel, level: 1 | 2 | 3) {
  return model.design.level === "mixed" ? level : model.design.level;
}

/** Uses the plan's supported icon mapping in every template. */
export function ScenarioIcon({
  model,
  name,
  size,
}: {
  model: PreviewRenderModel;
  name: IconName;
  size?: string;
}) {
  return (
    <Icon
      name={name}
      size={size}
      pack={
        model.design.iconPack === "auto" ? undefined : model.design.iconPack
      }
      variant={model.design.iconVariant}
    />
  );
}

/** Reports actual local outcomes and rearms the library's transient feedback state. */
export function useSampleOutcome() {
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<"success" | "error" | undefined>();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const report = useCallback((message: string, problem = false) => {
    clearTimeout(timer.current);
    setNotice(problem ? "" : message);
    setError(problem ? message : "");
    setFeedback(problem ? "error" : "success");
    timer.current = setTimeout(() => setFeedback(undefined), 1000);
  }, []);
  return { notice, error, feedback, report };
}

/**
 * Composes complete recipe regions while leaving identity, feedback, and motion to STE.
 * Screen changes move focus only when the visitor is already interacting inside the frame.
 */
export function ScenarioScaffold({
  model,
  navigate,
  children,
  aside,
  after,
  navigation,
  navigationAction,
  brand,
  notice,
  error,
  paletteSample,
}: ScenarioProps & {
  children: ReactNode;
  aside?: ReactNode;
  after?: ReactNode;
  navigation: readonly { screen: string; label: string; primary?: boolean }[];
  navigationAction?: ReactNode;
  brand?: string;
  notice?: string;
  error?: string;
}) {
  const scenario = SCENARIOS.find(
    (item) => item.id === model.preview.scenario,
  )!;
  const recipe = model.design.configuration.recipe ?? "split-hero";
  const areas = recipeAreas(recipe);
  const main = useRef<HTMLElement>(null);
  const previousScreen = useRef(model.preview.screen);
  useEffect(() => {
    if (previousScreen.current !== model.preview.screen && document.hasFocus())
      main.current?.focus({ preventScroll: true });
    previousScreen.current = model.preview.screen;
  }, [model.preview.screen]);
  const structure = model.design.primitive;
  const landmark = (part: TemplateLandmark) =>
    structure.primitive === part
      ? {
          "data-preview-target": "primitive",
          "data-template-primitive": part,
          "data-structural-preview": "",
          padding: structure.padding,
        }
      : {};
  const Page = structure.primitive === "page" ? Layout.Page : "div";
  const Main = structure.primitive === "main" ? Layout.Main : "main";
  const FooterContent =
    structure.primitive === "footer" ? Layout.Stack : Layout.Cluster;
  const NavigationItems =
    recipe === "app-shell" ? Layout.Stack : Layout.Cluster;
  const nav = (
    <nav aria-label={`${scenario.label} sample navigation`}>
      <NavigationItems gap={2}>
        {navigation.map((item) => (
          <Button
            key={item.screen}
            variant={
              item.primary || model.preview.screen === item.screen
                ? "primary"
                : "ghost"
            }
            data-preview-target={item.primary ? "action" : undefined}
            aria-pressed={model.preview.screen === item.screen}
            onClick={() => navigate(item.screen)}
          >
            {item.label}
          </Button>
        ))}
        {navigationAction}
      </NavigationItems>
    </nav>
  );
  const header = (
    <Layout.Header {...landmark("header")}>
      <Layout.Cluster gap={3} className="ly-justify-between">
        <strong className="studio-sample-brand" data-preview-target="brand">
          <span data-preview-target="icon">
            <ScenarioIcon model={model} name={scenario.icon} />
          </span>{" "}
          {model.copy.name || brand || "Your business"}
        </strong>
        <Badge>{scenario.label}</Badge>
      </Layout.Cluster>
      {structure.primitive === "header" && nav}
    </Layout.Header>
  );
  const footer = (
    <Layout.Footer {...landmark("footer")}>
      <FooterContent gap={3} className="ly-justify-between">
        <span>
          © {model.copy.name || brand || "Your business"} · Sample website
        </span>
        <span>
          <ScenarioIcon model={model} name="mail" /> hello@example.com
        </span>
      </FooterContent>
    </Layout.Footer>
  );
  const body = (
    <Main ref={main} tabIndex={-1} data-template-main {...landmark("main")}>
      {children}
    </Main>
  );
  return (
    <Page
      className="studio-scenario"
      data-template={scenario.id}
      {...landmark("page")}
    >
      <Layout.Stack>
        <Badge>Interactive sample · local data only</Badge>
        {!areas.header && header}
        {!areas.navigation && structure.primitive !== "header" && nav}
        <Layout.Recipe data-preview-target="layout" recipe={recipe}>
          {areas.header && (
            <Layout.Area area={areas.header}>{header}</Layout.Area>
          )}
          {areas.navigation && structure.primitive !== "header" && (
            <Layout.Area area={areas.navigation}>{nav}</Layout.Area>
          )}
          {areas.main ? (
            <Layout.Area area={areas.main}>{body}</Layout.Area>
          ) : (
            <Layout.Item span={recipe === "gallery" ? "full" : undefined}>
              {body}
            </Layout.Item>
          )}
          {aside &&
            (areas.aside ? (
              <Layout.Area area={areas.aside}>
                <aside>{aside}</aside>
              </Layout.Area>
            ) : (
              <Layout.Item>
                <aside>{aside}</aside>
              </Layout.Item>
            ))}
          {areas.footer && (
            <Layout.Area area={areas.footer}>{footer}</Layout.Area>
          )}
        </Layout.Recipe>
        {after}
        {paletteSample}
        {error && <p role="alert">{error}</p>}
        <p role="status" aria-live="polite">
          {notice || "Sample actions stay inside this preview."}
        </p>
        {!areas.footer && footer}
      </Layout.Stack>
    </Page>
  );
}
