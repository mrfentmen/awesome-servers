# lol-datadragon-mcp

MCP server for League of Legends game data. Keyless: it reads Riot's public Data Dragon.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_champions` | Champions with title and tags, for the latest patch |
| `get_items` | Items with their gold cost |

## Run

```bash
npx -y @mrfentmen/lol-datadragon-mcp
```

## Build and test

```bash
npm install
npm test
```
