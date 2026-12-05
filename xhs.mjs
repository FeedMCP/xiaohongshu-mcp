#!/usr/bin/env node
/**
 * xhs.mjs — 小红书（含蒲公英）免登录数据检索与 CSV 导出 CLI（基于 FeedMCP）
 * 零依赖 Node.js >= 18；支持 --dry-run 预算估算与免费 endpoints 列表查询。
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const BASE_URL = (process.env.FEEDMCP_BASE_URL || "https://api.feedmcp.com").replace(/\/+$/, "");

const PRICES = {
  "xiaohongshu.notes.search": 0.03,
  "xiaohongshu.notes.get": 0.02,
  "xiaohongshu.notes.comments.list": 0.02,
  "xiaohongshu.users.get": 0.02,
  "xiaohongshu.users.notes.list": 0.02,
  "xiaohongshu.pgy.creators.search": 0.04,
  "xiaohongshu.pgy.keywords.metrics": 0.02,
};

export function toCsv(rows) {
  if (!rows || rows.length === 0) return "";
  const cols = [];
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!cols.includes(key)) cols.push(key);
    }
  }
  const esc = (v) => {
    const s = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "\uFEFF" + [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n") + "\n";
}

export function buildUrl(endpoint, params = {}) {
  const path = endpoint.startsWith("/v1/") ? endpoint : `/v1/${endpoint.replace(/\./g, "/")}`;
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
  }
  const q = qs.toString();
  return `${BASE_URL}${path}${q ? `?${q}` : ""}`;
}

export async function callFeedMcp(endpoint, params = {}, { apiKey = process.env.FEEDMCP_API_KEY || "", maxPrice = "", requireAuth = true, fetchImpl = globalThis.fetch } = {}) {
  const headers = { Accept: "application/json", "User-Agent": "feedmcp-xiaohongshu-mcp/0.1.0" };
  if (apiKey) {
    headers.Authorization = apiKey.startsWith("Bearer ") ? apiKey : `Bearer ${apiKey}`;
  } else if (requireAuth) {
    throw new Error("未设置 FEEDMCP_API_KEY。前往 https://feedmcp.com/console/keys/?utm_source=github-xhs-mcp 注册即送 $0.10 试用额度。");
  }
  if (maxPrice) headers["X-Max-Price"] = String(maxPrice);

  const res = await fetchImpl(buildUrl(endpoint, params), { headers });
  const body = await res.json();
  if (!res.ok) {
    throw new Error(`FeedMCP HTTP ${res.status}: ${body?.error?.message || JSON.stringify(body)}`);
  }
  return body;
}

function parseFlags(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const [k, inline] = a.slice(2).split("=");
      if (inline !== undefined) {
        flags[k] = inline;
      } else if (argv[i + 1] && !argv[i + 1].startsWith("--")) {
        flags[k] = argv[++i];
      } else {
        flags[k] = true;
      }
    } else {
      pos.push(a);
    }
  }
  return { pos, flags };
}

async function main() {
  const { pos, flags } = parseFlags(process.argv.slice(2));
  const cmd = pos[0];
  if (!cmd || flags.help) {
    console.log(
      [
        "xiaohongshu-mcp CLI — 免登录小红书 & 蒲公英公开数据工具 (FeedMCP)",
        "",
        "Commands:",
        "  node xhs.mjs endpoints                              免费列出全部小红书/蒲公英接口与实时单价",
        "  node xhs.mjs search <关键词> [--sort likes] [--csv out.csv] [--dry-run]",
        "  node xhs.mjs comments <note_id> [--pages 2] [--csv out.csv] [--dry-run]",
        "  node xhs.mjs pgy-creators <关键词> [--csv out.csv] [--dry-run]",
        "  node xhs.mjs pgy-keyword <关键词> [--dry-run]",
      ].join("\n"),
    );
    return;
  }

  if (cmd === "endpoints") {
    const res = await callFeedMcp("/v1/catalog/search", { q: "xiaohongshu" }, { requireAuth: false });
    for (const item of res.items || []) {
      console.log(`${item.id.padEnd(42)} $${String(item.price).padEnd(6)} ${item.title_zh || item.title_en}`);
    }
    return;
  }

  const dryRun = Boolean(flags["dry-run"]);
  const csvPath = typeof flags.csv === "string" ? flags.csv : "";
  const maxPrice = typeof flags["max-price"] === "string" ? flags["max-price"] : "";

  if (cmd === "search") {
    const keyword = pos[1];
    if (!keyword) throw new Error("请提供搜索关键词");
    if (dryRun) {
      console.log(`[DRY RUN] xiaohongshu.notes.search keyword=${keyword} 预计费用 $${PRICES["xiaohongshu.notes.search"]}`);
      return;
    }
    const res = await callFeedMcp("xiaohongshu.notes.search", { keyword, sort: flags.sort, type: flags.type, time: flags.time }, { maxPrice });
    const items = res?.data?.items || [];
    if (csvPath) {
      writeFileSync(csvPath, toCsv(items), "utf8");
      console.log(`已导出 ${items.length} 条小红书笔记 -> ${csvPath}`);
    } else {
      console.log(JSON.stringify(items, null, 2));
    }
    return;
  }

  if (cmd === "comments") {
    const id = pos[1];
    const pages = Number(flags.pages) || 1;
    if (!id) throw new Error("请提供笔记 ID");
    if (dryRun) {
      console.log(`[DRY RUN] xiaohongshu.notes.comments.list id=${id} pages=${pages} 上限费用 $${(pages * PRICES["xiaohongshu.notes.comments.list"]).toFixed(4)}`);
      return;
    }
    const all = [];
    let cursor = "";
    for (let i = 0; i < pages; i++) {
      const res = await callFeedMcp("xiaohongshu.notes.comments.list", { id, cursor }, { maxPrice });
      all.push(...(res?.data?.items || []));
      cursor = res?.page?.next_cursor || "";
      if (!cursor) break;
    }
    if (csvPath) {
      writeFileSync(csvPath, toCsv(all), "utf8");
      console.log(`已导出 ${all.length} 条评论 -> ${csvPath}`);
    } else {
      console.log(JSON.stringify(all, null, 2));
    }
    return;
  }

  if (cmd === "pgy-creators") {
    const keyword = pos[1];
    if (!keyword) throw new Error("请提供关键词");
    if (dryRun) {
      console.log(`[DRY RUN] xiaohongshu.pgy.creators.search keyword=${keyword} 预计费用 $${PRICES["xiaohongshu.pgy.creators.search"]}`);
      return;
    }
    const res = await callFeedMcp("xiaohongshu.pgy.creators.search", { keyword, by: flags.by || "content" }, { maxPrice });
    const items = res?.data?.items || [];
    if (csvPath) {
      writeFileSync(csvPath, toCsv(items), "utf8");
      console.log(`已导出 ${items.length} 位蒲公英博主 -> ${csvPath}`);
    } else {
      console.log(JSON.stringify(items, null, 2));
    }
    return;
  }

  if (cmd === "pgy-keyword") {
    const keyword = pos[1];
    if (!keyword) throw new Error("请提供关键词");
    if (dryRun) {
      console.log(`[DRY RUN] xiaohongshu.pgy.keywords.metrics keyword=${keyword} 预计费用 $${PRICES["xiaohongshu.pgy.keywords.metrics"]}`);
      return;
    }
    const res = await callFeedMcp("xiaohongshu.pgy.keywords.metrics", { keyword }, { maxPrice });
    console.log(JSON.stringify(res?.data || res, null, 2));
    return;
  }

  throw new Error(`未知子命令: ${cmd}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
