# mtg-scryfall-mcp

MCP server for Magic: The Gathering card search. Keyless: it reads the public Scryfall API.

## Tools

| Tool | What it returns |
| --- | --- |
| `search_mtg_cards` | Cards with set, type, mana cost, rarity and USD price |

## Run

```bash
npx -y @mrfentmen/mtg-scryfall-mcp
```

## Build and test

```bash
npm install
npm test
```
