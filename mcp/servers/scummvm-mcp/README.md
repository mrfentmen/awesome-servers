# ScummVM MCP

Keyless MCP server for [ScummVM](https://www.scummvm.org/) adventure games. It wraps the local `scummvm` binary for version info, game detection, audio devices, and launching games, and edits ScummVM `scummvm.ini` config files directly.

## Requirements

- Node.js 18 or newer.
- ScummVM for `get_version`, `detect_games`, `launch_game`, and `list_audio_devices`. Install it from [scummvm.org](https://www.scummvm.org/downloads/) or set `SCUMMVM_BIN` to the full path of the binary.
- `read_config` and `set_config` work without ScummVM.
- Point the tools at game data you own. This server never downloads games.

## Install

```bash
npm install -g @mrfentmen/scummvm-mcp
```

## Use with an MCP client

```json
{
  "mcpServers": {
    "scummvm-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/scummvm-mcp"],
      "env": {
        "SCUMMVM_BIN": "/path/to/scummvm"
      }
    }
  }
}
```

No API key, account, or network connection is needed.

## Tools

| Tool | What it does |
| --- | --- |
| `get_version` | Run `scummvm --version` and return the version text. |
| `detect_games` | Run `scummvm --path=<dir> --detect` (plus `--game=<id>` when `gameId` is set). Lists games found in a folder without adding them to the config. |
| `launch_game` | Start ScummVM in the background (detached, no output capture) with `--config=<file>`, `--path=<dir>`, then either `--auto-detect` or a game ID. Returns the process ID. |
| `list_audio_devices` | Run `scummvm --list-audio-devices` and return the list. |
| `read_config` | Parse a `scummvm.ini` file and show its `[section]` blocks with `key = value` settings. |
| `set_config` | Set keys in one section of a `scummvm.ini` file. Creates the file or section if needed, makes a `.bak.<time>` backup of an existing file, checks the result, then writes it. |

### Inputs and limits

- Paths are local paths, 1 to 4096 characters. Relative paths are resolved from the server's working directory.
- `gameId` uses 1 to 64 letters, numbers, dots, dashes, or underscores.
- `launch_game` needs either `gameId` or `autoDetect: true`, not both. `path` and `configPath` are optional.
- `section` is 1 to 64 characters with no brackets. Setting names use 1 to 80 letters, numbers, dots, dashes, or underscores. Values are one line, up to 1000 characters.
- `set_config` keeps comments, blank lines, and other sections as they are.

## Limits and privacy

- No telemetry, no accounts. The server itself makes no network calls.
- `launch_game` starts ScummVM detached and returns at once with its PID. It does not capture game output and does not stop the game.
- `set_config` is the only tool that writes files. It makes a timestamped backup first (or reports that the file is new).
- If `scummvm` is missing, the tool returns a clear error with the download link.

## Development

```bash
npm install
npm run build
npm test
npm run test:smoke
```

`npm test` runs offline unit tests with a fake command runner and a fake spawner. `npm run test:smoke` starts the built server with a temporary stub `scummvm` binary. The real `scummvm` binary was not installed on the build machine.

MIT licence.
