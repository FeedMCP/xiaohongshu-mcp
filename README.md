# xiaohongshu-mcp — 小红书（含蒲公英）免登录 MCP Server 接入与 CLI 工具

**免 Cookie、免扫码登录、免本地 Playwright 浏览器，零封号风险把小红书（RedNote）与蒲公英 22 个公开数据接口接入 Claude Desktop、Cursor、Cherry Studio、Codex 与命令行。**

> 底层接入 [FeedMCP](https://feedmcp.com/zh/?utm_source=github-xhs-mcp) · [获取 API Key（送 $0.10 试用额度，无需绑卡）](https://feedmcp.com/console/keys/?utm_source=github-xhs-mcp) · [全部 22 个小红书与蒲公英接口](https://feedmcp.com/zh/apis/xiaohongshu/?utm_source=github-xhs-mcp)

---

## 一键接入 MCP 客户端

### 方式 1：远程 Streamable HTTP（推荐，零本地安装）

直接复制到 Cursor / Claude Code / Codex MCP 配置（[`configs/remote-http.json`](./configs/remote-http.json)）：

```json
{
  "mcpServers": {
    "feedmcp": {
      "url": "https://api.feedmcp.com/mcp",
      "headers": {
        "Authorization": "Bearer fmk_live_your_api_key"
      }
    }
  }
}
```

### 方式 2：本地 stdio 桥接（Claude Desktop / Cherry Studio / Cline）

复制到客户端配置（[`configs/claude-desktop.json`](./configs/claude-desktop.json)）：

```json
{
  "mcpServers": {
    "feedmcp": {
      "command": "npx",
      "args": ["-y", "@feedmcp/mcp"],
      "env": {
        "FEEDMCP_API_KEY": "fmk_live_your_api_key"
      }
    }
  }
}
```

---

## 覆盖的 22 个小红书 + 蒲公英核心能力

- **笔记与搜索**：关键词搜索（支持综合/最新/最多赞、图文/视频、时间范围筛选）、笔记正文详情、评论与楼中楼回复
- **博主账号**：博主资料、历史笔记列表、账号搜索
- **蒲公英商业数据**：达人搜索（含粉丝数、图文/视频报价、阅读与互动中位数、阅读成本）、相似博主、热门榜单、关键词搜索热度与关联词

---

## 命令行工具（零依赖 Node.js >= 18）

```bash
# 免 Key 免费列出全部小红书/蒲公英接口与实时单价
node xhs.mjs endpoints

# 预估费用（不消耗额度）
node xhs.mjs search "露营装备" --sort likes --dry-run

# 搜索笔记并导出 CSV
export FEEDMCP_API_KEY="fmk_live_your_api_key"
node xhs.mjs search "露营装备" --sort likes --csv camping_notes.csv

# 导出笔记评论做痛点分析
node xhs.mjs comments 6752f0f6000000000700e5b0 --pages 2 --csv comments.csv

# 查蒲公英达人报价与关键词热度
node xhs.mjs pgy-creators "露营" --csv creators.csv
node xhs.mjs pgy-keyword "露营"
```

---

## 测试

```bash
node --test test/xhs.test.mjs
```

## License

MIT
