# RetroPie MCP

Keyless, local-only MCP server for RetroPie and EmulationStation files: `es_systems.cfg`, `gamelist.xml`, and RetroArch `retroarch.cfg` overrides. It reads and updates config files, and makes a backup before every write.

## Install

```bash
npm install -g @mrfentmen/retropie-mcp
```

## Use with an MCP client

```json
{
  "mcpServers": {
    "retropie-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/retropie-mcp"]
    }
  }
}
```

No API key, account, or network connection is needed.

## Tools

| Tool | What it does |
| --- | --- |
| `list_systems` | List systems from `es_systems.cfg`: name, full name, ROM path, extensions, command, platform, theme. |
| `read_gamelist` | Read `gamelist.xml` and show games with their metadata, with paging. |
| `search_gamelist` | Search games in `gamelist.xml` by name or path text, with paging. |
| `update_gamelist` | Set metadata fields for one game. Makes a backup, validates XML, then writes the file. |
| `get_emulator_config` | Read a system's `retroarch.cfg` override, compare it with the shared base config, and optionally show the `es_systems.cfg` command. |
| `update_emulator_config` | Set `key = value` settings in a system's `retroarch.cfg`. Makes a backup of an existing file, then writes it. |
| `backup_config` | Copy a config file to a timestamped `.bak.<time>` file next to it or in a backup directory. |

### Inputs and limits

- Paths are local paths, 1 to 4096 characters.
- `esSystemsPath` defaults to `/etc/emulationstation/es_systems.cfg` on RetroPie. Pass a path to use another file.
- `configDir` defaults to `/opt/retropie/configs` on RetroPie. Files read are `<configDir>/<system>/retroarch.cfg` and `<configDir>/all/retroarch.cfg`.
- `limit`: 1 to 500. Default 100 for `read_gamelist`, 25 for `search_gamelist`.
- `update_gamelist` fields: `name`, `desc`, `rating`, `releasedate`, `developer`, `publisher`, `genre`, `players`, `image`, `thumbnail`, `marquee`, `video`, `favorite`, `playcount`, `lastplayed`, `hidden`. `favorite` and `hidden` are `true` or `false`; `rating` is 0 to 1; `playcount` is a non-negative integer.
- `update_emulator_config` setting names use lower-case letters, numbers, or underscores. Values are one line, up to 500 characters, and are written in quotes, for example `video_smooth = "false"`.

## Limits and privacy

- No network access, no telemetry, no accounts.
- Writes only happen in `update_gamelist`, `update_emulator_config`, and `backup_config`. Every write makes a timestamped backup first (or reports that the file is new).
- `update_gamelist` escapes XML and re-parses the result before writing.
- `update_emulator_config` writes `<configDir>/<system>/retroarch.cfg`. It does not touch the base `all/retroarch.cfg`.

## Development

```bash
npm install
npm run build
npm test
npm run test:smoke
```

`npm test` runs offline unit tests with temporary fixture files. `npm run test:smoke` starts the built server and runs the tools on temporary fixture files.

MIT licence.
