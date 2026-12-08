import {
  PRESET_CONFIGURATION_FACTORS as factors,
  PRESET_CONFIGURATION_LABEL,
  SUPPORTED_COMBINATIONS_LABEL,
} from "../data/atlas";
import { ECOSYSTEM_PACKAGES } from "../data/ecosystem";
import { withBasePath } from "../lib/site";

/** Publishes the count scope from the same manifest factors used by the total. */
export function ConfigurationReference() {
  return (
    <section
      id="configuration-reference"
      className="section-band ly-section"
      aria-labelledby="configuration-reference-title"
    >
      <div className="ly-wrapper ly-stack ly-gap-6">
        <div className="section-heading ly-stack ly-gap-4">
          <p className="section-label">Technical reference</p>
          <h2 id="configuration-reference-title">
            How this count is calculated
          </h2>
          <p>
            The client playground supports {PRESET_CONFIGURATION_LABEL} preset
            configurations across layout, appearance, and motion.
          </p>
        </div>
        <p className="ly-stack ly-gap-2">
          <strong>
            {factors.layouts} layouts × {factors.recipes} recipes ×{" "}
            {factors.densities} spacing densities × {factors.presets} visual
            presets × ({factors.sharedThemes} shared themes +{" "}
            {factors.nativeSchemesPerPreset} native scheme per preset) ×{" "}
            {factors.wrapperWidths} wrapper widths × {factors.displayModes}{" "}
            display modes × {factors.motionPresets} named motion presets ={" "}
            {PRESET_CONFIGURATION_LABEL}.
          </strong>
          <span>
            Layout and appearance account for {SUPPORTED_COMBINATIONS_LABEL}{" "}
            combinations. Each counted configuration adds a width, a display
            mode, and one enabled motion preset. Custom colors, timing, and
            interaction settings offer further choices.
          </span>
        </p>
        <p>
          <a
            className="interactive-surface"
            href={withBasePath("/lab/#workbench")}
          >
            Explore every configuration
          </a>{" "}
          in the client playground, adjust hover intensity and motion, and copy
          a custom color theme to share with your developer.
        </p>
        <div className="ly-stack ly-gap-3">
          <h3>Versions used by this showcase</h3>
          <ul>
            {ECOSYSTEM_PACKAGES.map((pkg) => (
              <li key={pkg.name}>
                <code>
                  {pkg.name}@{pkg.version}
                </code>
              </li>
            ))}
          </ul>
          <p>
            The total describes selectable settings. Release checks exercise
            representative configurations and workflows across browsers.
          </p>
          <p>
            Install examples pin these versions so you can reproduce the setup.
            Review the guides, exercise the controls your application uses, and
            verify them in your own browsers and workflows before release.
          </p>
        </div>
      </div>
    </section>
  );
}
