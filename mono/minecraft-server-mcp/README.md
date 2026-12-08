# minecraft-server-mcp

MCP server for Minecraft server status. Keyless: it reads the public mcsrvstat API.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_server_status` | Online state, players, version and MOTD |

## Run

```bash
npx -y @mrfentmen/minecraft-server-mcp
```

## Build and test

```bash
npm install
npm test
```
