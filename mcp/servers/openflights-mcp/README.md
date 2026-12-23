# OpenFlights MCP

Open aviation data from [OpenFlights](https://openflights.org/data.html): airports, airlines and airline routes. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/openflights-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "openflights-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/openflights-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `search_airports` | Search airports by name, city, country, IATA or ICAO code. Returns code, name, city, country and coordinates. |
| `airport` | Full details for one airport (IATA or ICAO): city, country, coordinates, altitude, timezone and type. |
| `search_airlines` | Search airlines by name, alias, callsign, IATA or ICAO code. Shows codes, callsign, country and active status. |
| `airport_routes` | Airline routes that start or end at one airport: airline, endpoints, stops, equipment and codeshare flag. |

## Notes

- Data comes from the OpenFlights `.dat` files on GitHub (`airports.dat`, `airlines.dat`, `routes.dat`); `\N` marks null fields.
- Each file is cached in memory for 10 minutes per server process (routes are about 2.4 MB).
- OpenFlights data is community-maintained and may not reflect current schedules.

## Data source

- [OpenFlights data](https://openflights.org/data.html)
- [jpatokal/openflights on GitHub](https://github.com/jpatokal/openflights/tree/master/data)

## Licence

MIT (data is from OpenFlights, licensed under ODbL)
