# steam-news-mcp

MCP server for Steam news and patch notes. Keyless: it reads the public Steam news API.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_news` | Latest posts for one app, with links, and the text when asked |
| `get_news_for_apps` | The newest post for several apps at once |

## Run

```bash
npx -y @mrfentmen/steam-news-mcp
```

## Build and test

```bash
npm install
npm test
```
