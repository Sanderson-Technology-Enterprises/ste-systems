/**
 * @module tests/mirror-lock
 * Guard the static studio's exact, unchanged-byte companion mirror selection.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const selected = [
  [
    "motion-style-css",
    "1.1.0",
    "sha512-Z8gDmJBX6qm0Ko87UKTSspxTW9agQhg1Y2uAWZtULS0v1BiZhSKCTP1TybEStVPej4amGMNgGKLjwM1Lueyaig==",
  ],
  [
    "ste-usk-react",
    "2.5.0",
    "sha512-rTK8ED0aBn8ORuN9spIuISOunz7VgOK2eDRg83GJwyStwh7YPvQ7jbMjMNdl7t7bGtsXztjg/T6of/I0+VOorA==",
  ],
];

test("pins the existing companion bytes to the qualified GitHub mirror", async () => {
  const manifest = JSON.parse(
    await readFile(join(root, "package.json"), "utf8"),
  );
  const lock = JSON.parse(
    await readFile(join(root, "package-lock.json"), "utf8"),
  );

  for (const [name, version, integrity] of selected) {
    const fullName = `@sanderson-technology-enterprises/${name}`;
    const entry = lock.packages[`node_modules/${fullName}`];
    assert.equal(manifest.dependencies[fullName], version, fullName);
    assert.equal(entry.version, version, fullName);
    assert.equal(entry.integrity, integrity, fullName);
    assert.equal(
      new URL(entry.resolved).origin,
      "https://npm.pkg.github.com",
      fullName,
    );
  }
});

test("authenticates the exact-source install with package-read Actions access", async () => {
  const npmrc = await readFile(join(root, ".npmrc"), "utf8");
  const workflow = await readFile(
    join(root, ".github", "workflows", "qualify-studio-source.yml"),
    "utf8",
  );

  assert.equal(
    npmrc.replace(/\r\n/gu, "\n"),
    "@sanderson-technology-enterprises:registry=https://npm.pkg.github.com\n" +
      "//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}\n",
  );
  assert.match(
    workflow,
    /permissions:\s*\n\s*contents: read\s*\n\s*packages: read/u,
  );
  assert.match(
    workflow,
    /- name: Install exact locked companion mirrors\s*\n\s*run: npm ci --ignore-scripts --no-audit --no-fund\s*\n\s*env:\s*\n\s*NODE_AUTH_TOKEN: \$\{\{ secrets\.GITHUB_TOKEN \}\}/u,
  );
});
