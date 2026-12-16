import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const mediaDirectory = fileURLToPath(new URL("..", import.meta.url));

function runCli(script, args, assertion) {
  const directory = mkdtempSync(resolve(tmpdir(), "trendzip-candidate-cli-"));
  const log = resolve(directory, "calls.log");
  try {
    const result = spawnSync(process.execPath, [
      "--import", resolve(mediaDirectory, "test-support/candidate-cli-api.mjs"),
      resolve(mediaDirectory, "scripts", script), ...args(directory),
    ], {
      encoding: "utf8", cwd: directory,
      env: {
        ...process.env,
        TRENDZIP_API_BASE_URL: "https://candidate-api.test",
        MEDIA_OPERATIONS_API_KEY: "test-only",
        GEMINI_API_KEY: script === "list-operational-candidates.mjs" ? "" : "test-only",
        GEMINI_BASE_URL: "https://gemini.test",
        CLOUDFLARE_ACCESS_CLIENT_ID: "", CLOUDFLARE_ACCESS_CLIENT_SECRET: "",
        MEDIA_TEST_CALL_LOG: log,
      },
    });
    const calls = existsSync(log) ? readFileSync(log, "utf8").trim().split("\n") : [];
    assertion(result, directory, calls);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test("candidate CLI needs no Gemini key and prints recent-topic reasons without mutations", () => {
  runCli("list-operational-candidates.mjs", () => [], (result, directory, calls) => {
    assert.equal(result.status, 0, result.stderr);
    const output = JSON.parse(result.stdout);
    assert.equal(output.reason, "NO_ELIGIBLE_CANDIDATE");
    assert.equal(output.candidates[0].conflictingContentId, 10);
    assert.equal(output.candidates[0].reason, "RECENT_TOPIC");
    assert.equal(calls.length, 4);
    assert.ok(calls.every((call) => call.startsWith("GET /api/")));
  });
});

test("prepare CLI exits 2 without Gemini, reservation or manifest when all topics are recent", () => {
  runCli("prepare-operational-draft.mjs", (directory) => [resolve(directory, "drafts")],
    (result, directory, calls) => {
      assert.equal(result.status, 2, result.stderr);
      const output = JSON.parse(result.stdout);
      assert.equal(output.duplicateDecision.reason, "NO_ELIGIBLE_CANDIDATE");
      assert.equal(output.generationAttemptCount, 0);
      assert.equal(existsSync(resolve(directory, "drafts")), false);
      assert.equal(calls.length, 4);
      assert.ok(calls.every((call) => call.startsWith("GET /api/")));
    });
});

test("dry-run CLI reports manual recent-topic hold and writes a zero-attempt report", () => {
  runCli("dry-run-operational-draft.mjs", (directory) => [
    resolve(directory, "reports"), "--keyword-id=101",
  ], (result, directory, calls) => {
    assert.equal(result.status, 2, result.stderr);
    const output = JSON.parse(result.stdout);
    assert.equal(output.duplicateDecision.reason, "RECENT_TOPIC");
    const report = JSON.parse(readFileSync(output.outputPath, "utf8"));
    assert.deepEqual(report.iterations, []);
    assert.equal(report.stability.attemptedCount, 0);
    assert.equal(calls.length, 4);
  });
});
