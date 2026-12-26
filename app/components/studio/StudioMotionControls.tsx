"use client";

import { useRef, useState } from "react";
import {
  Button,
  Form,
  Icon,
} from "@sanderson-technology-enterprises/ste-usk-react";
import { presets } from "@sanderson-technology-enterprises/motion-style-css";
import { animationPreset } from "../../lib/design-plan";
import { MOTION_EASINGS, type MotionSettings } from "../../lib/motion-settings";
import {
  STUDIO_PLAYBACK,
  studioScreenLabel,
  type StudioMotionControl,
} from "../../lib/studio-controls";

const DIRECTIONS = ["up", "down", "left", "right"] as const;
const MAX_MOTION_MILLISECONDS = 60_000;
const PLAYBACK_CHOICES = [
  { value: "motionEntrance", label: "Entrance" },
  { value: "motionExit", label: "Exit" },
  { value: "motionStagger", label: "Stagger" },
  { value: "motionChange", label: "Design change" },
] as const;

/** Formats numeric timing values for the last-edit summary. */
function motionTimeLabel(value: MotionSettings["duration"]) {
  return value === "random" ? "Random" : `${value} ms`;
}

/** Commits a complete timing edit before revealing the related sample. */
function MotionTimingInput({
  label,
  helpText,
  value,
  onFocus,
  onCommit,
}: {
  label: string;
  helpText: string;
  value: MotionSettings["duration"];
  onFocus?: () => void;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    setDraft(null);
    if (draft === null || draft === "") return;
    const next = Math.min(MAX_MOTION_MILLISECONDS, Math.max(0, Number(draft)));
    if (next !== value) onCommit(next);
  };
  return (
    <Form.Input
      className="interactive-surface"
      label={label}
      helpText={helpText}
      type="number"
      min={0}
      max={MAX_MOTION_MILLISECONDS}
      value={draft ?? (value === "random" ? "" : value)}
      placeholder={value === "random" ? "Random" : undefined}
      onChange={(event) => setDraft(event.currentTarget.value)}
      onFocus={onFocus}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commit();
        }
      }}
    />
  );
}

/** The installed Motion Style CSS effects with visibly directional variants. */
function supportsDirection(preset: MotionSettings["entrance"]) {
  return preset === "slide" || preset === "curtain" || preset === "scanline";
}

/** Keeps motion playback within reach of the live sample while settings scroll independently. */
export function StudioMotionPlayback({
  target,
  onTarget,
  onPlay,
  onStop,
  lastPlayback,
  onExpand,
}: {
  target: StudioMotionControl;
  onTarget: (target: StudioMotionControl) => void;
  onPlay: (target: StudioMotionControl) => void;
  onStop: () => void;
  lastPlayback?: StudioMotionControl;
  onExpand?: (opener: HTMLButtonElement) => void;
}) {
  return (
    <div className="studio-playback" role="group" aria-label="Preview playback">
      <Form.Select
        className="interactive-surface"
        fieldClassName="studio-playback-choice"
        label={<span className="ly-visually-hidden">Animation to preview</span>}
        value={target}
        options={PLAYBACK_CHOICES}
        onChange={(event) =>
          onTarget(event.currentTarget.value as StudioMotionControl)
        }
      />
      <Button
        id="studio-play-animation"
        aria-label={STUDIO_PLAYBACK[target]}
        onClick={() => onPlay(target)}
      >
        {target === "motionChange" ? "Test" : "Play"}
      </Button>
      <Button
        variant="secondary"
        aria-label="Replay"
        title="Replay last animation"
        disabled={!lastPlayback}
        onClick={() => lastPlayback && onPlay(lastPlayback)}
      >
        <Icon name="refresh" />
      </Button>
      <Button
        variant="secondary"
        aria-label="Stop and reset"
        title="Stop and reset the sample"
        onClick={onStop}
      >
        <Icon name="stop" />
      </Button>
      {target === "motionStagger" && onExpand && (
        <Button
          id="studio-play-larger"
          variant="secondary"
          className="studio-play-larger"
          onClick={(event) => onExpand(event.currentTarget)}
        >
          Play larger preview
        </Button>
      )}
    </div>
  );
}

/** Configure and test the same lifecycle motion settings used by the live template. */
export function StudioMotionControls({
  motion,
  onChange,
  playbackTarget,
  onTarget,
  onReset,
}: {
  motion: MotionSettings;
  onChange: (
    change: Partial<MotionSettings>,
    control: StudioMotionControl,
    summary?: string,
  ) => void;
  playbackTarget: StudioMotionControl;
  onTarget: (control: StudioMotionControl) => void;
  onReset: () => void;
}) {
  const direction = useRef<HTMLSelectElement>(null);
  const entranceMoves = supportsDirection(motion.entrance);
  const exitMoves = supportsDirection(motion.exit);
  const directional = entranceMoves || exitMoves;
  const directionTarget =
    exitMoves && (!entranceMoves || playbackTarget === "motionExit")
      ? "motionExit"
      : "motionEntrance";
  const options = (values: readonly string[]) =>
    values.map((value) => ({ value, label: studioScreenLabel(value) }));
  const surprise = () =>
    onChange(
      {
        enabled: true,
        entrance: presets[Math.floor(Math.random() * presets.length)],
        exit: presets[Math.floor(Math.random() * presets.length)],
        direction: DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)],
      },
      "motionEntrance",
      "Surprise motion preset applied.",
    );

  return (
    <>
      <p>
        Use Play above the sample to test the selected animation. Entrance and
        exit use the headline. Stagger plays across the sample items.
      </p>
      <Form.Checkbox
        className="interactive-surface"
        label="Enable motion"
        checked={motion.enabled}
        onChange={(event) =>
          onChange(
            { enabled: event.target.checked },
            "motionEntrance",
            event.target.checked ? "Motion enabled." : "Motion disabled.",
          )
        }
      />
      <div className="studio-row" role="group" aria-label="Motion presets">
        {(["none", "subtle", "expressive"] as const).map((name) => {
          const choice = animationPreset(name);
          const selected = JSON.stringify(motion) === JSON.stringify(choice);
          return (
            <Button
              key={name}
              variant={selected ? "primary" : "secondary"}
              aria-pressed={selected}
              onClick={() =>
                onChange(
                  choice,
                  "motionEntrance",
                  `${studioScreenLabel(name)} motion preset applied.`,
                )
              }
            >
              {studioScreenLabel(name)}
            </Button>
          );
        })}
        <Button variant="secondary" onClick={surprise}>
          Surprise me
        </Button>
      </div>
      <details>
        <summary className="interactive-surface">Advanced animation</summary>
        <Form.Checkbox
          className="interactive-surface"
          label="Animate design changes"
          helpText="Plays the selected entrance after a visual edit. Choose Design change in the playback bar to try it."
          checked={motion.animateConfigurationChanges}
          onFocus={() => onTarget("motionChange")}
          onChange={(event) =>
            onChange(
              { animateConfigurationChanges: event.target.checked },
              "motionChange",
              event.target.checked
                ? "Design-change animation enabled."
                : "Design-change animation disabled.",
            )
          }
        />
        <Form.Select
          className="interactive-surface"
          label="Entrance effect"
          value={motion.entrance}
          options={options(presets)}
          onFocus={() => onTarget("motionEntrance")}
          onChange={(event) =>
            onChange(
              { entrance: event.target.value as MotionSettings["entrance"] },
              "motionEntrance",
              `Entrance effect changed from ${studioScreenLabel(motion.entrance)} to ${studioScreenLabel(event.target.value)}.`,
            )
          }
        />
        <Form.Select
          className="interactive-surface"
          label="Exit effect"
          value={motion.exit}
          options={options(presets)}
          onFocus={() => onTarget("motionExit")}
          onChange={(event) =>
            onChange(
              { exit: event.target.value as MotionSettings["exit"] },
              "motionExit",
              `Exit effect changed from ${studioScreenLabel(motion.exit)} to ${studioScreenLabel(event.target.value)}.`,
            )
          }
        />
        <Form.Select
          className="interactive-surface"
          label="Direction"
          ref={direction}
          value={motion.direction}
          options={options(DIRECTIONS)}
          disabled={!directional}
          onFocus={() => onTarget(directionTarget)}
          helpText={
            directional
              ? "Applies to " +
                [entranceMoves && "entrance", exitMoves && "exit"]
                  .filter(Boolean)
                  .join(" and ") +
                "."
              : "Slide, Curtain, and Scanline respond to direction."
          }
          onChange={(event) =>
            onChange(
              { direction: event.target.value as MotionSettings["direction"] },
              directionTarget,
              `Direction changed from ${studioScreenLabel(motion.direction)} to ${studioScreenLabel(event.target.value)}.`,
            )
          }
        />
        {!directional && (
          <Button
            variant="secondary"
            onClick={() => {
              onChange(
                { entrance: "slide" },
                "motionEntrance",
                `Entrance effect changed from ${studioScreenLabel(motion.entrance)} to Slide.`,
              );
              requestAnimationFrame(() => direction.current?.focus());
            }}
          >
            Use Slide entrance
          </Button>
        )}
        <Form.Select
          className="interactive-surface"
          label="Easing"
          value={motion.easing}
          options={options(MOTION_EASINGS)}
          onChange={(event) =>
            onChange(
              { easing: event.target.value },
              playbackTarget,
              `Easing changed from ${studioScreenLabel(motion.easing)} to ${studioScreenLabel(event.target.value)}.`,
            )
          }
        />
        {(
          [
            [
              "duration",
              "Duration (ms)",
              "How long each animation runs. Set 0 for an instant change.",
            ],
            ["delay", "Delay (ms)", "How long playback waits before starting."],
            [
              "interval",
              "Stagger interval (ms)",
              "Time between the start of one sample item and the next.",
            ],
          ] as const
        ).map(([key, label, helpText]) => (
          <MotionTimingInput
            key={key}
            label={label}
            helpText={helpText}
            value={motion[key]}
            onFocus={
              key === "interval" ? () => onTarget("motionStagger") : undefined
            }
            onCommit={(value) =>
              onChange(
                { [key]: value },
                key === "interval" ? "motionStagger" : playbackTarget,
                `${label.replace(" (ms)", "")} changed from ${motionTimeLabel(motion[key])} to ${motionTimeLabel(value)}.`,
              )
            }
          />
        ))}
      </details>
      <Button variant="secondary" onClick={onReset}>
        Reset animation
      </Button>
    </>
  );
}
