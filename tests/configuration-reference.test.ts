import assert from "node:assert/strict";
import test from "node:test";
import { presets as motionPresets } from "@sanderson-technology-enterprises/motion-style-css";
import layout from "layout-style-css/manifest.json";
import ui from "ui-style-kit-css/manifest.json";
import * as atlas from "../app/data/atlas";

const { COMBINATION_FACTORS, LAYOUT_DENSITIES, SUPPORTED_COMBINATIONS } = atlas;

test("public count factors reproduce the manifest inventory without counting display modes", () => {
  assert.deepEqual(COMBINATION_FACTORS, {
    layouts: layout.personalities.length,
    recipes: layout.recipes.length,
    densities: LAYOUT_DENSITIES.length,
    presets: ui.presets.length,
    sharedThemes: ui.themes.length,
    nativeSchemesPerPreset: 1,
  });
  const {
    layouts,
    recipes,
    densities,
    presets,
    sharedThemes,
    nativeSchemesPerPreset,
  } = COMBINATION_FACTORS;
  assert.equal(
    SUPPORTED_COMBINATIONS,
    layouts *
      recipes *
      densities *
      presets *
      (sharedThemes + nativeSchemesPerPreset),
  );
  assert.equal("modes" in COMBINATION_FACTORS, false);
  assert.ok(
    SUPPORTED_COMBINATIONS > layouts * recipes * presets * sharedThemes,
  );
});

test("preset configuration count includes wrapper widths, display modes, and motion presets", () => {
  assert.deepEqual(atlas.PRESET_CONFIGURATION_FACTORS, {
    ...COMBINATION_FACTORS,
    wrapperWidths: layout.wrappers.length,
    displayModes: ui.modes.length,
    motionPresets: motionPresets.length,
  });
  assert.equal(atlas.PRESET_CONFIGURATION_COUNT, 77_968_800);
  assert.equal(atlas.PRESET_CONFIGURATION_LABEL, "77,968,800");
});
