# Lottery MCP

Lottery results and a ticket checker for six games: Powerball, Mega Millions, UK Lotto, EuroMillions, Thunderball and Set for Life. Keyless — no signup, no API key, no environment variables.

## Sources

| Game id | Game | Source |
|---|---|---|
| `powerball` | Powerball (US) | New York State Open Data (Socrata dataset `d6yy-54nr`) |
| `mega-millions` | Mega Millions (US) | New York State Open Data (Socrata dataset `5xaw-6ayf`) |
| `uk-lotto` | UK Lotto | UK National Lottery draw-history page |
| `euromillions` | EuroMillions | UK National Lottery draw-history page |
| `thunderball` | Thunderball | UK National Lottery draw-history page |
| `set-for-life` | Set for Life | UK National Lottery draw-history page |

## Install

```bash
npx -y @mrfentmen/lottery-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "lottery-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/lottery-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_games` | List the six games with how many numbers each needs. |
| `latest_draw` | Latest draw for one game: date, draw number, numbers, special ball(s), multiplier. |
| `draw_history` | Recent draws, newest first, with an optional `before_date`. |
| `check_ticket` | Check your numbers (main numbers first, then special ball(s)) against the latest draw or a chosen date. |

## Notes

- US history goes back to 2010 (Powerball) or 2002 (Mega Millions). UK history covers the last 50–100 draws (about a year for Lotto and EuroMillions, two years for Thunderball).
- UK Lotto draws carry an extra number set in the source data ("additional numbers"); it is shown when present.
- `check_ticket` checks main-number matches and special-ball matches; it does not calculate prize amounts.
- Responses are cached in memory for the session.

## Licence

MIT
