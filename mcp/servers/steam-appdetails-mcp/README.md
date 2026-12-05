# steam-appdetails-mcp

MCP server for the Steam store. Keyless: it reads the public store endpoints.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_app_details` | Price, release, developers, platforms and genres for one app |
| `search_apps` | Games on the Steam store matching a name |

## Run

```bash
npx -y @mrfentmen/steam-appdetails-mcp
```

## Build and test

```bash
npm install
npm test
```
