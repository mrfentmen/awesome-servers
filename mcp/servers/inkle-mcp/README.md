# ink MCP

Keyless MCP server for the [ink](https://github.com/inkle/ink) interactive fiction language. It wraps the official `inklecate` command-line compiler and player, and inspects `.ink` source without any binary.

## Requirements

- Node.js 18 or newer.
- `inklecate` installed locally for `compile_story`, `run_story`, and `validate_story`. Download it from [inkle/ink releases](https://github.com/inkle/ink/releases), or set `INKLECATE_BIN` to the full path of the binary.
- `inspect_story` works without `inklecate`.

## Install

```bash
npm install -g @mrfentmen/inkle-mcp
```

## Use with an MCP client

```json
{
  "mcpServers": {
    "inkle-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/inkle-mcp"],
      "env": {
        "INKLECATE_BIN": "/path/to/inklecate"
      }
    }
  }
}
```

No API key, account, or network connection is needed.

## Tools

| Tool | What it does |
| --- | --- |
| `compile_story` | Compile a `.ink` file to JSON with `inklecate -o <output> <story>`. Refuses to replace an existing output file unless `overwrite` is true. |
| `run_story` | Play a `.ink` story non-interactively with `inklecate -p <story>`. Sends `inputs` as lines to the story prompts and returns the transcript. |
| `validate_story` | Compile the story to a temporary file with `inklecate -o` and remove it. Returns errors and warnings. |
| `inspect_story` | Read `.ink` source without `inklecate`: line and word counts, knots, stitches, includes, variables, lists, constants, and TODO/FIXME lines. |

### Inputs and limits

- Paths are local paths, 1 to 4096 characters. Relative paths are resolved from the server's working directory.
- `outputPath`: default is the story path with `.json` instead of `.ink`.
- `inputs`: up to 50 lines, each up to 200 characters. Choice numbers like `"1"` pick a choice; `"q"` quits.
- `timeoutMs`: 100 to 600000. Default 30000.
- `compile_story` and `validate_story` run `inklecate` with the story file's folder as the working directory, so `INCLUDE` paths resolve next to the story.
- `inspect_story` reads files up to 2 MB.

## Limits and privacy

- No network access, no telemetry, no accounts.
- `compile_story` writes only the output JSON file. `validate_story` uses a temporary folder and removes it.
- `run_story` pipes the given inputs to `inklecate` and closes its input. It never waits for a real person.
- Output is capped at 200000 characters per stream.
- If `inklecate` is missing, the tool returns a clear error with the install link.

## Development

```bash
npm install
npm run build
npm test
npm run test:smoke
```

`npm test` runs offline unit tests with a fake command runner. `npm run test:smoke` starts the built server with a temporary stub `inklecate` binary. The real `inklecate` binary was not installed on the build machine.

MIT licence.
