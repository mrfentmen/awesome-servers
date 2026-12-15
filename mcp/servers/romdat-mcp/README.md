# ROM DAT Verifier MCP

Keyless, local-only MCP server for No-Intro and Redump style Logiqx XML DAT files. It parses DAT files, hashes local files, verifies matches, finds missing entries, and writes reports.

It never downloads, copies, or distributes ROMs. It only reads local files and writes the one report file you name.

## Install

```bash
npm install -g @mrfentmen/romdat-mcp
```

## Use with an MCP client

```json
{
  "mcpServers": {
    "romdat-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/romdat-mcp"]
    }
  }
}
```

No API key, account, or network connection is needed.

## Tools

| Tool | What it does |
| --- | --- |
| `parse_dat` | Parse a Logiqx XML DAT file and show its header, game count, ROM entry count, total size, and sample games. |
| `hash_file` | Hash one local file and report size, CRC32, MD5, SHA1, and SHA256. |
| `verify_file` | Check one file against a DAT by size and hashes. Reports `MATCH` with game and ROM, or `NO MATCH`. |
| `identify_file` | Identify one file against a single DAT file or all `.dat` and `.xml` DAT files in a directory. |
| `find_missing` | Scan a ROM directory and list DAT ROM entries that no file matches, plus the count of extra files. |
| `export_report` | Scan a ROM directory against a DAT and write a full JSON or Markdown report to a local file. |

### Inputs and limits

- Paths are local paths, 1 to 4096 characters.
- `limit` for `find_missing`: 1 to 500 missing entries to list. Default 50.
- `format` for `export_report`: `markdown` or `json`. Default `markdown`.
- DAT format: Logiqx XML `<datafile>` with `<header>` and `<game>` (or `<machine>`) entries holding `<rom>` tags with `name`, `size`, `crc`, `md5`, and `sha1`.
- Matching requires the size to match when the DAT gives a size, plus at least one matching hash (SHA1, MD5, or CRC32).
- `export_report` refuses to overwrite the DAT file itself.

## Limits and privacy

- No network access, no telemetry, no accounts.
- The only write action is `export_report`, which writes the report file to the path you give.
- Directories are scanned recursively. Hashing large sets can take time because every file is read in full.

## Development

```bash
npm install
npm run build
npm test
npm run test:smoke
```

`npm test` runs offline unit tests with temporary fixture files. `npm run test:smoke` starts the built server and runs the tools on temporary fixture files.

MIT licence.
