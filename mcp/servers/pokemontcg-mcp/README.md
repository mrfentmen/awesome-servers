# pokemontcg-mcp

MCP server for the Pokémon TCG API. Keyless, ungated: it reads the public api.pokemontcg.io endpoints.

## Tools

| Tool | What it returns |
| --- | --- |
| `search_cards` | Cards matching an API query, with set, rarity and image |
| `get_card` | One card by id |

## Run

```bash
npx -y @mrfentmen/pokemontcg-mcp
```

## Build and test

```bash
npm install
npm test
```
