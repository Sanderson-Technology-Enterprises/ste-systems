const basePath = "";
const origin = "https://stesystems.com";
const productionUrl = `${origin}/`;
const labPath = "/lab/";
const componentsPath = "/components/";

/** Public site identity shared by page metadata and structured data. */
export const SITE = {
  basePath,
  origin,
  name: "STE Systems",
  title: "STE Systems | Accessible Four-Library Design System",
  description:
    "Design a STE website with over 75 million configurations. Explore four CSS libraries, STE USK React, and the private STE-Core and STE-SDK toolkit.",
  url: productionUrl,
  labPath,
  labUrl: new URL(labPath.replace(/^\/+/, ""), productionUrl).href,
  componentsPath,
  componentsUrl: new URL(componentsPath.replace(/^\/+/, ""), productionUrl)
    .href,
  repository: "https://github.com/Sanderson-Technology-Enterprises/ste-systems",
  socialImage: `${productionUrl}ste-systems-social-preview.png`,
  socialImageAlt:
    "STE Systems: four CSS layers for structure, appearance, interaction, and motion. Motion Style CSS is the newest addition.",
  brandLogoPath: "ste-systems-logo.png",
  brandLogo: `${productionUrl}ste-systems-logo.png`,
  brandLogoAlt: "STE Systems logo",
  owner: {
    name: "Sanderson Technology Enterprises",
    legalName: "Sanderson Technology Enterprises LLC",
    title: "Sanderson Technology Enterprises | Strategic Platform Development",
    slogan: "Strategic Platform Development",
    url: "https://sandersontechnologyenterprises.com/",
    github: "https://github.com/Sanderson-Technology-Enterprises",
    organizationId: "https://sandersontechnologyenterprises.com/#organization",
    logo: "https://sandersontechnologyenterprises.com/assets/icon-512.png",
    image:
      "https://sandersontechnologyenterprises.com/assets/social-preview.png",
    description:
      "Software studio building creator-owned web platforms, private content systems, admin dashboards, and operational workflows for specialized businesses.",
  },
  customizedPlatforms: {
    name: "Customized Platforms",
    url: "https://customizedplatforms.com/",
  },
  productLine: "A product of Sanderson Technology Enterprises LLC",
  locale: "en_US",
} as const;

type VerificationEnvironment = Readonly<Record<string, string | undefined>>;

type VerificationMetadata = {
  google?: string;
  other?: Record<string, string>;
};

/**
 * Prefix local assets with the build-inlined public path, including client-mounted examples.
 * @param path Site-local route or asset path.
 * @param requestedBasePath Explicit override for root exports and Node-only callers.
 * @returns The normalized export-aware path.
 */
export function withBasePath(
  path: string,
  requestedBasePath = process.env.NEXT_PUBLIC_PAGES_BASE_PATH ??
    process.env.PAGES_BASE_PATH ??
    "",
): string {
  const trimmedBasePath = requestedBasePath.trim();
  const normalizedBasePath = trimmedBasePath
    ? `/${trimmedBasePath.replace(/^\/+|\/+$/g, "")}`
    : "";
  const normalizedPath = path === "/" ? "/" : `/${path.replace(/^\/+/, "")}`;

  if (!normalizedBasePath || normalizedBasePath === "/") {
    return normalizedPath;
  }

  return normalizedPath === "/"
    ? `${normalizedBasePath}/`
    : `${normalizedBasePath}${normalizedPath}`;
}

/** Resolves metadata assets against the canonical site URL, never the host root. */
export function absoluteSiteAsset(path: string): string {
  return new URL(path.replace(/^\/+/, ""), SITE.url).href;
}

/** Omits optional ownership-verification tags until a real trimmed token exists. */
export function buildVerificationMetadata(
  environment: VerificationEnvironment = process.env,
): VerificationMetadata | undefined {
  const google = environment.GOOGLE_SITE_VERIFICATION?.trim();
  const bing = environment.BING_SITE_VERIFICATION?.trim();

  if (!google && !bing) return undefined;

  return {
    ...(google ? { google } : {}),
    ...(bing ? { other: { "msvalidate.01": bing } } : {}),
  };
}
