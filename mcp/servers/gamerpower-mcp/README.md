# gamerpower-mcp

MCP server for free game giveaways. Keyless: it reads the public GamerPower API.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_giveaways` | Live giveaways, filterable by platform |
| `get_giveaway` | One giveaway with worth, platforms and end date |

Platforms: `pc`, `steam`, `epic-games-store`, `gog`, `ps5`, `xbox-series-x-s`, `switch`, `android`, `ios`.

## Run

```bash
npx -y @mrfentmen/gamerpower-mcp
```

## Build and test

```bash
npm install
npm test
```
