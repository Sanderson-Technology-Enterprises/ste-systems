"use client";

import { useState, type CSSProperties } from "react";
import {
  Badge,
  Button,
  Layout,
} from "@sanderson-technology-enterprises/ste-usk-react";
import { getUiPrefix } from "../../../data/catalog";
import type { PreviewRenderModel } from "../../../lib/preview-protocol";
import {
  STUDIO_COLOR_ROLES,
  type StudioColorRole,
} from "../../../lib/studio-controls";

/** Resolve a supported RGB role in the template's active material or named palette. */
export function templateColor(
  model: PreviewRenderModel,
  role: StudioColorRole,
) {
  const { theme, ui } = model.design.configuration;
  const prefix = theme === "native" ? getUiPrefix(ui) : "usk";
  return "rgb(var(--" + prefix + "-" + role + "-rgb))";
}

/** Demonstrate the edited role on a practical foreground, surface, or action state. */
export function TemplatePaletteSample({
  model,
  role,
}: {
  model: PreviewRenderModel;
  role: StudioColorRole;
}) {
  const [activated, setActivated] = useState(false);
  const color = templateColor(model, role);
  const label = STUDIO_COLOR_ROLES[role];
  const sampleAction = model.copy.action || "Try sample action";
  const textRole = role.startsWith("text") || role.endsWith("-text");
  const paint: CSSProperties = textRole
    ? { color }
    : { backgroundColor: color };
  const isAction =
    role.startsWith("primary") ||
    role.startsWith("secondary") ||
    role === "focus";
  const isStatus =
    role.startsWith("success") ||
    role.startsWith("warning") ||
    role.startsWith("danger");
  const status = role.startsWith("success")
    ? "Sample action complete."
    : role.startsWith("warning")
      ? "Review this sample before continuing."
      : "Enter a valid value to continue.";
  const borderPaint =
    role === "border" ? { border: "2px solid " + color } : paint;
  const actionPaint =
    role === "focus"
      ? { outline: "2px solid " + color, outlineOffset: "2px" }
      : paint;
  return (
    <Layout.Surface
      as="section"
      padding={4}
      aria-label={label}
      data-preview-target="palette-sample"
    >
      <Layout.Stack gap={3}>
        <strong>{label}</strong>
        {isAction ? (
          <>
            <Button
              data-palette-color={role}
              style={actionPaint}
              variant={role.startsWith("secondary") ? "secondary" : "primary"}
              onClick={() => setActivated(true)}
            >
              {sampleAction}
            </Button>
            {activated && <span role="status">Sample action tested.</span>}
          </>
        ) : isStatus ? (
          <p data-palette-color={role} style={paint}>
            {status}
          </p>
        ) : role.startsWith("accent") ? (
          <Badge data-palette-color={role} style={paint}>
            Featured
          </Badge>
        ) : role === "link" ? (
          <p>
            Learn more{" "}
            <a
              data-palette-color={role}
              href="mailto:hello@example.com"
              onClick={(event) => {
                event.preventDefault();
                setActivated(true);
              }}
              style={{ color }}
            >
              about the sample website
            </a>
            {activated && " · Sample link tested."}
          </p>
        ) : (
          <Layout.Section
            data-palette-color={role}
            style={borderPaint}
            padding={2}
          >
            {model.copy.headline || "Sample website content"}
          </Layout.Section>
        )}
      </Layout.Stack>
    </Layout.Surface>
  );
}
