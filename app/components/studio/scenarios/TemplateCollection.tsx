"use client";

import { Children, isValidElement, type ReactNode } from "react";
import { Layout } from "@sanderson-technology-enterprises/ste-usk-react";
import {
  layoutPrimitives,
  type PrimitiveConfiguration,
} from "../../labs/LayoutExplorer";
import { isTemplateLandmark } from "../../../lib/studio-controls";

/**
 * Apply the selected public Layout primitive to the template's own collection.
 * The child shells let lifecycle motion run independently of card interactions.
 */
export function TemplateCollection({
  label,
  configuration,
  children,
  minColumnWidth,
}: {
  label: string;
  configuration: PrimitiveConfiguration;
  children: ReactNode;
  minColumnWidth?: string;
}) {
  const { gap, padding, align, justify, columns, ratio, scroll } =
    configuration;
  const inLandmark = isTemplateLandmark(configuration.primitive);
  const primitive = inLandmark ? "grid" : configuration.primitive;
  const Primitive = layoutPrimitives[primitive];
  const items = Children.toArray(children).map((child, index) => (
    <div
      key={isValidElement(child) ? child.key : index}
      data-motion-item
      data-preview-target={index === 0 ? "surface" : undefined}
    >
      {child}
    </div>
  ));
  const [lead, ...remaining] = items;
  let content: ReactNode = items;
  switch (primitive) {
    case "sidebar":
      content = (
        <>
          <Layout.SidebarItem position="side">{lead}</Layout.SidebarItem>
          <Layout.SidebarItem position="content">
            <Layout.Stack gap={gap}>{remaining}</Layout.Stack>
          </Layout.SidebarItem>
        </>
      );
      break;
    case "cover":
      content = (
        <Layout.CoverCenter>
          <Layout.Stack gap={gap}>{items}</Layout.Stack>
        </Layout.CoverCenter>
      );
      break;
    case "frame":
      content = (
        <Layout.Scroll limit="bounded" maxBlockSize="100%">
          <Layout.Stack gap={gap}>{items}</Layout.Stack>
        </Layout.Scroll>
      );
      break;
    case "media":
      content = (
        <>
          {lead}
          <Layout.MediaActions>
            <Layout.Stack gap={gap}>{remaining}</Layout.Stack>
          </Layout.MediaActions>
        </>
      );
      break;
    case "switcher":
      content = (
        <>
          {lead}
          <Layout.Grid minColumnWidth="10rem" gap={gap}>
            {remaining}
          </Layout.Grid>
        </>
      );
      break;
    case "panes":
      content = (
        <>
          {lead}
          <Layout.Stack gap={gap}>{remaining}</Layout.Stack>
        </>
      );
      break;
    case "action-bar":
      content = (
        <>
          <Layout.ActionGroup position="start">{lead}</Layout.ActionGroup>
          <Layout.ActionGroup position="end">{remaining}</Layout.ActionGroup>
        </>
      );
      break;
    case "mosaic":
      content = items.map((item, index) => (
        <Layout.Item key={item.key} span={index === 0 ? 6 : 3}>
          {item}
        </Layout.Item>
      ));
      break;
  }
  const options =
    primitive === "grid"
      ? { minColumnWidth, columns: columns === "auto" ? undefined : columns }
      : primitive === "frame"
        ? { ratio }
        : primitive === "scroll"
          ? { limit: scroll, maxBlockSize: "18rem" }
          : primitive === "center"
            ? { maxInlineSize: "28rem" }
            : primitive === "section"
              ? {
                  spacing: "default" as const,
                  padding: padding < 4 ? (4 as const) : padding,
                }
              : primitive === "panes"
                ? { paneSize: "22rem", minItemWidth: "16rem" }
                : primitive === "reel"
                  ? { minItemWidth: "24rem", maxItemWidth: "28rem" }
                  : {};

  return (
    <section aria-label={label} data-preview-target="list">
      <Primitive
        as="div"
        gap={gap}
        padding={padding}
        align={align}
        justify={justify}
        {...options}
        data-preview-target={inLandmark ? undefined : "primitive"}
        data-template-primitive={inLandmark ? undefined : primitive}
      >
        {content}
      </Primitive>
    </section>
  );
}
