# IAEA LiveChart MCP

Nuclear structure and decay data from the [IAEA LiveChart of Nuclides](https://nds.iaea.org/relnsd/vcharthtml/VChartHTML.html). Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/iaea-livechart-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "iaea-livechart-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/iaea-livechart-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `get_ground_state` | Ground-state properties: spin-parity, half-life, abundance, decay modes, binding energy, mass excess and Q-values. |
| `get_levels` | Energy levels (keV), spin-parity, half-life and decay branches. |
| `get_gammas` | Gamma transitions: energy, relative intensity, multipolarity, mixing ratio, start/end levels, conversion coefficient. |
| `get_decay_radiation` | Decay radiation lines by type: `a` alpha, `bp` beta+, `bm` beta-, `g` gamma, `e` electron, `x` X-ray. |

## Notes

- Nuclides use mass number + element symbol: `60ni`, `4he`, `235u`, `60co`.
- Data comes live from `nds.iaea.org/relnsd/v1/data` as CSV and is cached in memory per session.
- Energies are in keV; atomic mass is in micro-u as returned by the API.

## Data source

- [LiveChart data API guide](https://www-nds.iaea.org/relnsd/vcharthtml/api_v0_guide.html)

## Licence

MIT
