# minecraft-skin-mcp

MCP server for Minecraft skins. Keyless: it reads the public Mojang profile and session APIs.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_minecraft_skin` | UUID plus direct skin and cape texture links |

## Run

```bash
npx -y @mrfentmen/minecraft-skin-mcp
```

## Build and test

```bash
npm install
npm test
```
