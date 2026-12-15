# LinuxGSM MCP

Keyless MCP server for [LinuxGSM](https://linuxgsm.com/) game servers. It runs LinuxGSM server scripts for status, details, start, stop, restart, and update, and reads log files. An allowlist of server names is required for every server action.

## Requirements

- Node.js 18 or newer.
- A LinuxGSM install on the machine (or reachable filesystem) with servers laid out as `<serverDir>/<name>/<name>`, for example `/home/lgsm/csgoserver/csgoserver`.
- `bash` on the PATH, or set `LGSM_BASH` to the full path of a bash binary.
- Set `LINUXGSM_DIR` to the folder that holds the server folders, or pass `serverDir` to each tool.

## Install

```bash
npm install -g @mrfentmen/linuxgsm-mcp
```

## Use with an MCP client

```json
{
  "mcpServers": {
    "linuxgsm-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/linuxgsm-mcp"],
      "env": {
        "LINUXGSM_DIR": "/home/lgsm"
      }
    }
  }
}
```

No API key, account, or network connection is needed by this server.

## Tools

| Tool | What it does |
| --- | --- |
| `list_servers` | List folders under `serverDir` that contain a script with the same name. Optional `allowlist` marks each server as allowed or not allowed. |
| `get_status` | Run `bash <serverDir>/<name>/<name> status`. |
| `get_details` | Run `bash <serverDir>/<name>/<name> details`. |
| `get_logs` | Read the newest file in `<serverDir>/<name>/log/<logType>/` and return the last `lines` lines. `logType` is `script`, `server`, or `console`. |
| `start_server` | PRIVILEGED: run `bash <serverDir>/<name>/<name> start`. |
| `stop_server` | PRIVILEGED: run `bash <serverDir>/<name>/<name> stop`. |
| `restart_server` | PRIVILEGED: run `bash <serverDir>/<name>/<name> restart`. |
| `update_server` | PRIVILEGED: run `bash <serverDir>/<name>/<name> update`. |

### Inputs and limits

- `serverDir` is 1 to 4096 characters; the default comes from `LINUXGSM_DIR`. It is required when `LINUXGSM_DIR` is not set.
- `server` and every `allowlist` entry use 1 to 64 letters, numbers, dots, dashes, or underscores. `allowlist` holds 1 to 100 names.
- Every tool except `list_servers` requires `allowlist`, and the requested server must be in it. A server outside the allowlist is refused before any script runs.
- `timeoutMs` for `get_status`, `get_details`, start, stop, restart, and update is 100 to 300000, default 60000. A timeout stops the process with a kill signal and returns an error.
- `get_logs` `lines` is 1 to 1000, default 50. Log files must be 10 MB or smaller.
- A non-zero exit from the server script returns an error with its output.

## Limits and privacy

- No telemetry, no accounts. The server itself makes no network calls. LinuxGSM scripts may use the network for their own work, like updates.
- Scripts run directly with `bash` and an argument array. No shell string is built, and server names cannot contain path separators or shell characters.
- Start, stop, restart, and update change the state of the server. Treat them as privileged actions.
- `get_logs` only reads files in the server's `log/<logType>` folder. The server never writes files.

## Development

```bash
npm install
npm run build
npm test
npm run test:smoke
```

`npm test` runs offline unit tests with a fake command runner. `npm run test:smoke` starts the built server and runs a shell stub server script with real `bash`. No real LinuxGSM install was present on the build machine, so real LinuxGSM script behaviour was not tested.

MIT licence.
