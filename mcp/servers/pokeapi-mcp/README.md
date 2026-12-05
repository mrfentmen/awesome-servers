# pokeapi-mcp

MCP server for PokéAPI. Keyless, ungated: it reads the public PokéAPI.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_pokemon` | Types, abilities, base stats and sprite for one Pokémon |
| `get_move` | Type, power, accuracy and effect for one move |
| `get_ability` | Generation and effect for one ability |

## Run

```bash
npx -y @mrfentmen/pokeapi-mcp
```

## Build and test

```bash
npm install
npm test
```
