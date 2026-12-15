# Yarn Spinner MCP

Keyless MCP server for [Yarn Spinner](https://docs.yarnspinner.dev/) dialogue scripts. It wraps the official `ysc` command-line tool, and lists nodes from `.yarn` files without any binary.

## Requirements

- Node.js 18 or newer.
- `ysc` (Yarn Spinner Console) for `compile_yarn`, `run_yarn`, `validate_project`, and `extract_lines`. Install it with `dotnet tool install -g YarnSpinner.Console`, download it from [YarnSpinner-Console releases](https://github.com/YarnSpinnerTool/YarnSpinner-Console/releases), or set `YSC_BIN` to the full path of the binary.
- `list_nodes` works without `ysc`.

## Install

```bash
npm install -g @mrfentmen/yarnspinner-mcp
```

## Use with an MCP client

```json
{
  "mcpServers": {
    "yarnspinner-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/yarnspinner-mcp"],
      "env": {
        "YSC_BIN": "/path/to/ysc"
      }
    }
  }
}
```

No API key, account, or network connection is needed.

## Tools

| Tool | What it does |
| --- | --- |
| `compile_yarn` | Compile `.yarn` files with `ysc compile` into `<name>.yarnc`, `<name>-Lines.csv`, and `<name>-Metadata.csv`. Refuses to replace existing outputs unless `overwrite` is true. |
| `run_yarn` | Run `.yarn` files with `ysc run`. Passes `--auto-advance` by default, an optional `--start-node`, and sends `inputs` as prompt lines. |
| `validate_project` | Compile `.yarn` files into a temporary folder with `ysc compile` and remove it. Returns errors and warnings. |
| `list_nodes` | Read `.yarn` files without `ysc`: node title, file, line number, tags, and body line count. |
| `extract_lines` | Extract dialogue lines to a CSV file with `ysc extract --format csv`. Supports `columns` and `defaultName`. |

### Inputs and limits

- Paths are local paths, 1 to 4096 characters. Relative paths are resolved from the server's working directory.
- `files`: 1 to 50 `.yarn` paths.
- `compile_yarn`: default output folder is the first script's folder. Default output name is the script name, or `Output` for several files. The name uses 1 to 80 letters, numbers, dots, dashes, or underscores.
- `run_yarn`: `startNode` is 1 to 100 letters, numbers, spaces, dots, dashes, or underscores. `inputs` is up to 50 lines of 200 characters; an empty string presses Enter. `timeoutMs` is 100 to 600000, default 30000.
- `extract_lines`: `columns` is 1 to 12 names, and must include `text` and `id` when set. `defaultName` is 1 to 100 characters.
- `list_nodes` reads files up to 2 MB each.

## Limits and privacy

- No network access, no telemetry, no accounts.
- `compile_yarn` writes only inside the chosen output folder. `validate_project` uses a temporary folder and removes it. `extract_lines` writes only the chosen CSV path.
- `run_yarn` pipes the given inputs to `ysc` and closes its input. It never waits for a real person.
- Output is capped at 200000 characters per stream.
- If `ysc` is missing, the tool returns a clear error with the install link.

## Development

```bash
npm install
npm run build
npm test
npm run test:smoke
```

`npm test` runs offline unit tests with a fake command runner. `npm run test:smoke` starts the built server with a temporary stub `ysc` binary. The real `ysc` binary was not installed on the build machine.

MIT licence.
