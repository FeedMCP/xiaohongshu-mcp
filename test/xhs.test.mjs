import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { buildUrl, callFeedMcp, toCsv } from "../xhs.mjs";

test("buildUrl and toCsv format cleanly", () => {
  assert.equal(
    buildUrl("xiaohongshu.notes.search", { keyword: "露营", sort: "likes" }),
    "https://api.feedmcp.com/v1/xiaohongshu/notes/search?keyword=%E9%9C%B2%E8%90%A5&sort=likes",
  );
  const csv = toCsv([{ id: "1", title: 'Hello, "XHS"' }]);
  assert.match(csv, /"Hello, ""XHS"""/);
});

test("CLI --dry-run runs without API key", () => {
  const res = spawnSync(process.execPath, ["xhs.mjs", "search", "露营装备", "--dry-run"], {
    cwd: new URL("..", import.meta.url),
    encoding: "utf8",
  });
  assert.equal(res.status, 0, res.stderr);
  assert.match(res.stdout, /DRY RUN/);
});

test("live free endpoints listing succeeds without key", async () => {
  const res = await callFeedMcp("/v1/catalog/search", { q: "xiaohongshu" }, { requireAuth: false });
  assert.ok(Array.isArray(res.items) && res.items.length > 0);
});
