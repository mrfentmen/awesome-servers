# steam-deals-mcp

MCP server for Steam store deals. Keyless: it reads the public Steam store feed.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_specials` | Games discounted on the Steam store right now |
| `get_top_sellers` | The best selling games on the Steam store |
| `get_new_releases` | The newest releases on the Steam store |

## Run

```bash
npx -y @mrfentmen/steam-deals-mcp
```

## Build and test

```bash
npm install
npm test
```
