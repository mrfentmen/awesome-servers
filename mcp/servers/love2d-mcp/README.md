# LOVE2D MCP

Keyless MCP server for the [LÖVE](https://love2d.org/) game framework. It runs local games with the `love` binary, packs project folders into `.love` archives with Node's built-in zlib, inspects and validates projects, and serves a short offline reference.

## Requirements

- Node.js 18 or newer.
- LÖVE for `run_game`. Install it from [love2d.org](https://love2d.org/) or set `LOVE_BIN` to the full path of the `love` binary.
- `package_love`, `inspect_project`, `validate_project`, and `read_docs` work without LÖVE.

## Install

```bash
npm install -g @mrfentmen/love2d-mcp
```

## Use with an MCP client

```json
{
  "mcpServers": {
    "love2d-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/love2d-mcp"],
      "env": {
        "LOVE_BIN": "/path/to/love"
      }
    }
  }
}
```

No API key, account, or network connection is needed.

## Tools

| Tool | What it does |
| --- | --- |
| `run_game` | Run a project folder or `.love` file with `love <path> [args]`. Captures stdout and stderr, and stops the process after `timeoutMs` (default 10000). |
| `package_love` | Pack a project folder into a `.love` ZIP archive with `main.lua` at its root. Creates the folder entries with forward slashes, skips `.git`, and rejects symbolic links. Refuses to replace an existing file unless `overwrite` is true. |
| `inspect_project` | Inspect a project folder or `.love` archive: type, `main.lua`, `conf.lua`, file counts, total size, Lua file count, top-level entries, and common `conf.lua` settings. |
| `validate_project` | Check a project folder or `.love` archive: `main.lua` exists and is non-empty text; `conf.lua` has `love.conf` (warning); Lua files are not binary. |
| `read_docs` | Return a short built-in reference for one topic: `callbacks`, `graphics`, `input`, `audio`, `filesystem`, `timer`, `physics`, `conf`, or `packaging`. |

### Inputs and limits

- Paths are local paths, 1 to 4096 characters. Relative paths are resolved from the server's working directory.
- `run_game`: `args` is up to 20 strings of 200 characters. `timeoutMs` is 100 to 60000, default 10000. A timeout is reported as `Status: stopped after N ms timeout`, not as an error. A non-zero exit is an error with the game's output.
- `package_love`: default output is the project folder path with `.love` added. Up to 5000 files, 50 MB per file, 200 MB total. Only files are stored; `.git` folders are skipped and symbolic links are rejected.
- `inspect_project`: `.love` archives up to 200 MB; folders are scanned with the same limits as packing.
- `validate_project`: checks that `main.lua` is present; `conf.lua` issues and binary-looking Lua files are warnings.

## Limits and privacy

- No telemetry, no accounts. The server itself makes no network calls.
- `read_docs` returns short static notes written for this package. It is not the full LÖVE wiki.
- `package_love` is the only tool that writes files, and it writes only the chosen output path.
- If `love` is missing, `run_game` returns a clear error with the download link.
- Game runs use `love <path>` with no shell, and stop with a kill signal when `timeoutMs` ends.

## Development

```bash
npm install
npm run build
npm test
npm run test:smoke
```

`npm test` runs offline unit tests with a fake command runner. `npm run test:smoke` starts the built server with a temporary stub `love` binary. The real `love` binary was not installed on the build machine.

MIT licence.
