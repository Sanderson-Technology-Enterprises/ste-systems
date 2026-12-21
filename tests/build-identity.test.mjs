/**
 * @module tests/build-identity
 * Verify that the static studio artifact reports only installed packages.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import test from "node:test";

import {
  resolveStudioSourceIdentity,
  writeStudioBuildIdentity,
} from "../scripts/record-build-identity.mjs";

test("binds hosted source identity to a clean checkout and rejects dirty or conflicting builds", async () => {
  const root = await mkdtemp(join(tmpdir(), "ste-systems-source-"));
  const previous = process.env.RENDER_GIT_COMMIT;
  assert.ok(resolve(root).startsWith(`${resolve(tmpdir())}${sep}`));
  try {
    execFileSync("git", ["init", "-q", root], { windowsHide: true });
    await writeFile(join(root, "tracked.txt"), "reviewed source\n");
    execFileSync("git", ["-C", root, "add", "tracked.txt"], {
      windowsHide: true,
    });
    execFileSync(
      "git",
      [
        "-C",
        root,
        "-c",
        "user.name=STE Test",
        "-c",
        "user.email=ste-test@example.invalid",
        "commit",
        "-qm",
        "Fixture",
      ],
      { windowsHide: true },
    );
    const commit = execFileSync("git", ["-C", root, "rev-parse", "HEAD"], {
      encoding: "utf8",
      windowsHide: true,
    }).trim();
    process.env.RENDER_GIT_COMMIT = commit;
    assert.deepEqual(resolveStudioSourceIdentity(root), {
      sourceState: "clean",
      sourceCommit: commit,
      checkoutCommit: commit,
    });
    process.env.RENDER_GIT_COMMIT = "a".repeat(40);
    assert.throws(() => resolveStudioSourceIdentity(root), /match/i);
    process.env.RENDER_GIT_COMMIT = commit;
    await writeFile(join(root, "untracked.txt"), "not reviewed\n");
    assert.throws(() => resolveStudioSourceIdentity(root), /dirty/i);
    delete process.env.RENDER_GIT_COMMIT;
    assert.deepEqual(resolveStudioSourceIdentity(root), {
      sourceState: "dirty",
      sourceCommit: null,
      checkoutCommit: commit,
    });
  } finally {
    if (previous === undefined) delete process.env.RENDER_GIT_COMMIT;
    else process.env.RENDER_GIT_COMMIT = previous;
    await rm(root, { recursive: true, force: true });
  }
});

test("refuses to publish a studio receipt for a different Render commit", async () => {
  const output = join(tmpdir(), `ste-systems-conflict-${randomUUID()}.json`);
  const previous = process.env.RENDER_GIT_COMMIT;
  const checkout = execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
    windowsHide: true,
  }).trim();
  process.env.RENDER_GIT_COMMIT =
    checkout === "a".repeat(40) ? "b".repeat(40) : "a".repeat(40);
  try {
    await assert.rejects(
      writeStudioBuildIdentity({ root: resolve("."), output }),
      /match/i,
    );
    await assert.rejects(readFile(output, "utf8"), /ENOENT/u);
  } finally {
    if (previous === undefined) delete process.env.RENDER_GIT_COMMIT;
    else process.env.RENDER_GIT_COMMIT = previous;
    await unlink(output).catch(() => {});
  }
});

test("labels source from a checkout without Git as unverified or provider attested", async () => {
  const root = await mkdtemp(join(tmpdir(), "ste-systems-no-git-"));
  const previous = process.env.RENDER_GIT_COMMIT;
  const previousGitDir = process.env.GIT_DIR;
  assert.ok(resolve(root).startsWith(`${resolve(tmpdir())}${sep}`));
  try {
    delete process.env.RENDER_GIT_COMMIT;
    assert.deepEqual(resolveStudioSourceIdentity(root), {
      sourceState: "unverified",
      sourceCommit: null,
      checkoutCommit: null,
    });
    process.env.GIT_DIR = resolve(".git");
    assert.deepEqual(resolveStudioSourceIdentity(root), {
      sourceState: "unverified",
      sourceCommit: null,
      checkoutCommit: null,
    });
    delete process.env.GIT_DIR;
    process.env.RENDER_GIT_COMMIT = "f".repeat(40);
    assert.deepEqual(resolveStudioSourceIdentity(root), {
      sourceState: "provider-attested",
      sourceCommit: "f".repeat(40),
      checkoutCommit: null,
    });
    await writeFile(join(root, ".git"), "gitdir: missing\n");
    assert.throws(() => resolveStudioSourceIdentity(root), /Git metadata/i);
    process.env.RENDER_GIT_COMMIT = "invalid";
    assert.throws(() => resolveStudioSourceIdentity(root), /invalid/i);
  } finally {
    if (previous === undefined) delete process.env.RENDER_GIT_COMMIT;
    else process.env.RENDER_GIT_COMMIT = previous;
    if (previousGitDir === undefined) delete process.env.GIT_DIR;
    else process.env.GIT_DIR = previousGitDir;
    await rm(root, { recursive: true, force: true });
  }
});

test("records the installed studio identity without server runtime or private values", async () => {
  const output = join(tmpdir(), `ste-systems-build-${randomUUID()}.json`);
  const oldToken = process.env.TEST_PRIVATE_TOKEN;
  process.env.TEST_PRIVATE_TOKEN = "private-test-token-do-not-publish";
  try {
    const identity = await writeStudioBuildIdentity({
      root: resolve("."),
      output,
    });
    assert.deepEqual(JSON.parse(await readFile(output, "utf8")), identity);
    assert.equal(identity.consumerId, "ste-systems");
    assert.equal(identity.buildTarget, "static-studio");
    assert.equal(identity.packageInspection, "observed-unverified-release");
    assert.match(identity.checkoutCommit, /^[a-f0-9]{40}$/u);
    assert.ok(["clean", "dirty"].includes(identity.sourceState));
    assert.equal(
      identity.sourceCommit,
      identity.sourceState === "clean" ? identity.checkoutCommit : null,
    );
    assert.deepEqual(identity.runtimeEvidence, {
      mode: "not-applicable",
      status: "not-applicable",
    });
    assert.deepEqual(identity.providerEvidence, []);
    const packages = new Map(
      identity.packages.map((entry) => [entry.name, entry]),
    );
    assert.equal(packages.get("next").installedVersion, "16.4.6");
    assert.equal(
      packages.get("@sanderson-technology-enterprises/ste-usk-react")
        .installedVersion,
      "2.5.0",
    );
    assert.equal(packages.get("ui-style-kit-css").installedVersion, "2.9.0");
    assert.match(
      packages.get("ui-style-kit-css").packageSha256,
      /^[a-f0-9]{64}$/u,
    );
    for (const name of [
      "@sanderson-technology-enterprises/core",
      "@sanderson-technology-enterprises/payments",
      "@sanderson-technology-enterprises/workforce",
    ]) {
      assert.equal(packages.has(name), false);
    }
    assert.ok(
      !JSON.stringify(identity).includes("private-test-token-do-not-publish"),
    );
  } finally {
    await unlink(output).catch(() => {});
    if (oldToken === undefined) delete process.env.TEST_PRIVATE_TOKEN;
    else process.env.TEST_PRIVATE_TOKEN = oldToken;
  }
});

test("publishes the studio identity with the static export", async () => {
  const identity = JSON.parse(
    await readFile(resolve("out", "build-identity.json"), "utf8"),
  );
  assert.equal(identity.consumerId, "ste-systems");
  assert.equal(identity.buildTarget, "static-studio");
  assert.ok(
    ["clean", "dirty", "provider-attested", "unverified"].includes(
      identity.sourceState,
    ),
  );
  assert.equal(identity.runtimeEvidence.status, "not-applicable");
});
