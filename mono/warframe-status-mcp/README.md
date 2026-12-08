# warframe-status-mcp

MCP server for Warframe world state. Keyless: it reads the public warframe status API.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_fissures` | Live void fissures with node, mission, enemy and end time |

Tiers: `Lith`, `Meso`, `Neo`, `Axi`, `Requiem`.

## Run

```bash
npx -y @mrfentmen/warframe-status-mcp
```

## Build and test

```bash
npm install
npm test
```
