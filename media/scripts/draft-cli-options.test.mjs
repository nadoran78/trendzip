import assert from "node:assert/strict";
import test from "node:test";
import { parseDraftCliOptions } from "./draft-cli-options.mjs";

test("draft CLI accepts keyword selection alongside the existing output directory", () => {
  assert.deepEqual(parseDraftCliOptions([]), { outputDirectory: null, keywordId: null });
  assert.deepEqual(parseDraftCliOptions(["out/drafts", "--keyword-id", "101"]), {
    outputDirectory: "out/drafts", keywordId: 101,
  });
  assert.deepEqual(parseDraftCliOptions(["--keyword-id=101", "out/drafts"]), {
    outputDirectory: "out/drafts", keywordId: 101,
  });
});

test("draft CLI rejects malformed, duplicated and unsupported selection options", () => {
  for (const args of [
    ["--keyword-id"], ["--keyword-id=0"], ["--keyword-id=-1"], ["--keyword-id=1.5"],
    ["--keyword-id=NaN"], ["--keyword-id=9007199254740992"],
    ["--keyword-id=1", "--keyword-id=2"], ["--force"], ["one", "two"],
  ]) assert.throws(() => parseDraftCliOptions(args));
});
