# steamcharts-mcp

MCP server over [SteamCharts](https://steamcharts.com) — live and historical concurrent
player counts for any Steam game, plus the live charts.

No API key. SteamCharts publishes its tables as plain HTML pages; this parses them with a
browser User-Agent, one request per tool call.

## Tools (5)

| Tool | What it gives you |
|---|---|
| `get_history` | Monthly average, gain, gain % and peak players for one app |
| `get_all_time_peak` | Highest concurrent players on record for one app, and the month |
| `top_games` | Live charts: most players right now |
| `trending_games` | Games climbing fastest over 24 hours |
| `all_time_peaks` | Biggest concurrent peaks in Steam history |

`appid` accepts a Steam app id, a `store.steampowered.com/app/<id>` URL, or a
`steamcharts.com/app/<id>` URL.

## Why it is useful

Review counts and review scores are lagging signals. Concurrent players tell you whether
a game is alive this week, whether a patch brought people back, and whether a launch was
real. This is the only public source for that history.

## Install

```bash
npx -y @mrfentmen/steamcharts-mcp
```

Claude Desktop / Claude Code config:

```json
{
  "mcpServers": {
    "steamcharts": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/steamcharts-mcp"]
    }
  }
}
```

## Requirements

- Node 20+
- Internet access to steamcharts.com

## Develop

```bash
npm install
npm run build
npm test
```
