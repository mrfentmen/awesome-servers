# steam-news-mcp

MCP server for Steam news. Keyless, ungated: it reads the public Steam Web API news endpoint.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_news` | Latest Steam news posts for one game, with dates and links |

## Run

```bash
npx -y @mrfentmen/steam-news-mcp
```

## Build and test

```bash
npm install
npm test
```
