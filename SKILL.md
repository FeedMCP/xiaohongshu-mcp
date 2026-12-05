---
name: xiaohongshu-research
description: No-login Xiaohongshu (RedNote) + PGY creator/keyword research skill powered by FeedMCP MCP server (`https://api.feedmcp.com/mcp`). Supports note search, full note text, comments, blogger profiles, PGY commercial rates, and keyword metrics.
---

# Xiaohongshu (RedNote) + PGY Research Skill

Use the `feedmcp` MCP server to fetch read-only Xiaohongshu and PGY public data without cookies, headless browsers, or account ban risks.

## Recommended Endpoints

1. `xiaohongshu.notes.search` (`$0.03`) — Search notes by `keyword`, `sort` (`general`/`latest`/`likes`), `type` (`any`/`video`/`image`), `time` (`any`/`day`/`week`/`half_year`).
2. `xiaohongshu.notes.get` (`$0.02`) — Full note text, tags, author, likes, saves, comments, shares by `id` or `url`.
3. `xiaohongshu.notes.comments.list` (`$0.02`) — Paginated note comments for user pain-point mining.
4. `xiaohongshu.users.get` / `xiaohongshu.users.notes.list` (`$0.02`) — Blogger profile & recent notes.
5. `xiaohongshu.pgy.creators.search` (`$0.04`) — PGY commercial bloggers with followers, picture/video quotes, read & engagement medians.
6. `xiaohongshu.pgy.keywords.metrics` / `xiaohongshu.pgy.keywords.related` — Keyword search volume and related high-intent words.

Always run free `find`/`describe` first and confirm total cost before multi-page batches.
