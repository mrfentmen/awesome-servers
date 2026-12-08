# fandom-mcp

MCP server for game wikis on Fandom. Keyless: it reads the public MediaWiki API.

## Tools

| Tool | What it returns |
| --- | --- |
| `search_wiki` | Pages matching a query, with a snippet and a link |

Wiki is the subdomain: `minecraft`, `dota2`, `warframe`, `pathofexile`, and so on.

## Run

```bash
npx -y @mrfentmen/fandom-mcp
```

## Build and test

```bash
npm install
npm test
```
