"use client";

import { useEffect, useRef } from "react";
import {
  Button,
  Layout,
} from "@sanderson-technology-enterprises/ste-usk-react";
import type { InspectorGroup } from "../../lib/inspector-state";
import { STUDIO_EFFECTS, type StudioControl } from "../../lib/studio-controls";

/** Connects a guide prompt to the setting or playback that completes it. */
interface GuideStep {
  group: InspectorGroup;
  field: string;
  action: string;
  control: StudioControl;
  tip: string;
}

const GUIDE_STEPS = [
  {
    group: "Content",
    field: "studio-headline",
    action: "Edit the headline",
    control: "headline",
    tip:
      "Change Headline and press Enter. The preview brings the " +
      STUDIO_EFFECTS.headline[0].toLowerCase() +
      " into view.",
  },
  {
    group: "Page layout",
    field: "studio-page-arrangement",
    action: "Try a page arrangement",
    control: "arrangement",
    tip: "Choose a page arrangement and look for the outline around the template's layout.",
  },
  {
    group: "Motion",
    field: "studio-play-animation",
    action: "Play a transition",
    control: "motionEntrance",
    tip: "Select Play above the sample to see the headline move. Change the effect in Advanced animation, then use Replay.",
  },
] as const satisfies readonly GuideStep[];

/** Provides three short exercises using the same controls as the regular editor. */
export function StudioGuide({
  onStep,
  onClose,
}: {
  onStep: (step: GuideStep) => void;
  onClose: () => void;
}) {
  const firstStep = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    firstStep.current?.focus();
  }, []);
  return (
    <section
      id="studio-guide"
      className="studio-guide"
      aria-label="Website builder guide"
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <Layout.Cluster gap={2}>
        {GUIDE_STEPS.map((step, index) => (
          <Button
            key={step.group}
            ref={index === 0 ? firstStep : undefined}
            variant="secondary"
            onClick={() => onStep(step)}
          >
            {step.action}
          </Button>
        ))}
        <Button variant="ghost" onClick={onClose}>
          Close guide
        </Button>
      </Layout.Cluster>
    </section>
  );
}
