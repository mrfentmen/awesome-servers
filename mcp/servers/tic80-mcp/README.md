# TIC-80 MCP

Keyless MCP server for the [TIC-80](https://tic80.com/) fantasy console. It drives the local `tic80` binary with console commands (`--cli --cmd`), and inspects cart files without any binary.

## Requirements

- Node.js 18 or newer.
- The `tic80` binary for `new_cart`, `run_cart`, `export_html`, `export_native`, `export_sprites`, and `export_sound`. Download it from [tic80.com](https://tic80.com/) or set `TIC80_BIN` to the full path of the binary.
- `inspect_cart` works without `tic80`.

## Install

```bash
npm install -g @mrfentmen/tic80-mcp
```

## Use with an MCP client

```json
{
  "mcpServers": {
    "tic80-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/tic80-mcp"],
      "env": {
        "TIC80_BIN": "/path/to/tic80"
      }
    }
  }
}
```

No API key, account, or network connection is needed by this server.

## Tools

| Tool | What it does |
| --- | --- |
| `new_cart` | Run `new [language] & save <output> & exit` in the TIC-80 console. Saves a `.tic` or `.png` cart. Refuses to replace an existing file unless `overwrite` is true. |
| `run_cart` | Run a cart in console-only mode: `tic80 <cart> --cli --skip --fs <folder>`. Stops the process after `timeoutMs` and returns its output. |
| `export_html` | Run `load <cart> & export html <output> & exit`. Writes a web export file. |
| `export_native` | Run `load <cart> & export <target> <output> & exit`. Targets: `win`, `linux`, `linuxarm`, `mac`, `macintel`, `binary`. Default `binary`. |
| `export_sprites` | Run `load <cart> & export sprites <output> [bank=N] [vbank=N] & exit`. `bank` is 0 to 7, `vbank` is 0 or 1. |
| `export_sound` | Run `load <cart> & export sfx <output> id=N & exit` or `export music <output> id=N & exit`. `sfx` ids are 0 to 63, `music` ids are 0 to 7. |
| `inspect_cart` | Read a cart file without TIC-80: kind, size, SHA-256; for text carts also language, lines, words, and whether a `TIC()` function exists. |

### Inputs and limits

- Paths are local paths, 1 to 4096 characters. Relative paths are resolved from the server's working directory.
- Paths used in TIC-80 console commands must not contain `&`.
- `new_cart` languages: `lua`, `moon`, `yue`, `fennel`, `js`, `scheme`, `squirrel`, `python`, `wren`, `ruby`, `janet`, `miniscript`, `gravity`, `forth`, `wasm`.
- `new_cart` output must end with `.tic` or `.png`. Default is the TIC-80 default language.
- All export tools refuse to replace an existing output file unless `overwrite` is true.
- `run_cart` `timeoutMs` is 100 to 60000, default 5000. A timeout is reported as `Status: stopped after N ms timeout`, not as an error.
- `inspect_cart` reads files up to 5 MB.

## Limits and privacy

- No telemetry, no accounts. The server itself makes no network calls.
- TIC-80 runs with `--cli --skip --fs <folder> --cmd "<script> & exit"`. Console scripts use absolute paths and end with `exit`.
- Exports use the TIC-80 binary's own exporters. Some exports download runtime files and need network access from TIC-80.
- If `tic80` is missing, the tool returns a clear error with the download link.

## Development

```bash
npm install
npm run build
npm test
npm run test:smoke
```

`npm test` runs offline unit tests with a fake command runner. `npm run test:smoke` starts the built server with a temporary stub `tic80` binary. The real `tic80` binary was not installed on the build machine.

MIT licence.
