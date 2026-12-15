# Hangar MCP

Keyless MCP server for the Hangar plugin catalog (PaperMC). It reads public Minecraft plugin data: projects, versions, channels, and download links.

## Install

```bash
npm install -g @mrfentmen/hangar-mcp
```

## Use with an MCP client

```json
{
  "mcpServers": {
    "hangar-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/hangar-mcp"]
    }
  }
}
```

No API key or account is needed. This server is read-only.

## Tools

| Tool | What it does |
| --- | --- |
| `search_plugins` | Search public Hangar projects by query, platform, category, or sort order. |
| `get_plugin` | Get project details, stats, license, links, keywords, and supported platform versions. Accepts a slug, numeric ID, or `owner/slug`. |
| `list_versions` | List project versions with channel, author, review state, files, and sizes. Filter by channel, platform, or platform version. |
| `get_version` | Get one version's details, dependencies, description, files, hashes, and URLs. |
| `list_channels` | List channels seen in the project's public versions with flags and counts. |
| `get_download_url` | Resolve the download URL, file name, size, and SHA-256 for one version and platform. |

### Inputs

- `project`: slug (e.g. `WorldEdit`), numeric ID (`6`), or `owner/slug` (`EngineHub/WorldEdit`).
- `version`: version name or numeric ID.
- `platform`: `PAPER`, `VELOCITY`, or `WATERFALL` (case-insensitive).
- `limit`: 1 to 25. Default 10. `offset`: 0 or more.

## Limits and privacy

- Reads public Hangar API v1 endpoints only. No write tools and no credentials.
- Sends a custom `User-Agent`. Requests are paced and responses are cached for 5 minutes.
- Hangar rate limits are dynamic; the docs suggest about 20 requests per 5 seconds. The client retries one 429 or 5xx response after a short wait.
- Hangar API v1 has no separate channels endpoint, so `list_channels` derives channels from the project's public versions.
- `get_download_url` returns a link and metadata. It does not download the file. Check the SHA-256 before using a jar.
- Data source and API docs: https://hangar.papermc.io/v3/api-docs

## Development

```bash
npm install
npm run build
npm test
npm run test:smoke
```

`npm test` runs offline unit tests. `npm run test:smoke` starts the built server and calls the live Hangar API.

MIT licence.
