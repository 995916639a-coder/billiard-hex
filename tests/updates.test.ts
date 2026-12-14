import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseUpdates } from "../src/views/updates/parseUpdates.ts";

test("version history starts with the app version and has unique entries", () => {
  const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const markdown = readFileSync(new URL("../update.md", import.meta.url), "utf8");
  const releases = parseUpdates(markdown);
  assert.equal(releases[0]?.version, version);
  assert.equal(releases.length, markdown.match(/^### /gm)?.length);
  assert.equal(new Set(releases.map((release) => release.version)).size, releases.length);
});

test("version notes keep separate entries and remove list markers", () => {
  const markdown = [
    "### 1.0.1 · 新版", "", "- 第一条", "- 第二条", "",
    "### 1.0.0 · 首版", "", "- 首次发布",
  ].join("\r\n");
  assert.deepEqual(parseUpdates(markdown), [
    { version: "1.0.1", title: "新版", changes: ["第一条", "第二条"] },
    { version: "1.0.0", title: "首版", changes: ["首次发布"] },
  ]);
});
