# I Ching MCP

The I Ching (Book of Changes) in English translation: all 64 hexagrams with judgments, images, six line texts and commentary — list them, read one by number or name, or search the text. Keyless — no signup, no API key, no environment variables.

Text is James Legge's 1882 translation (*The Yi King*, Sacred Books of the East, vol. XVI), public domain. The lightly modernised dataset comes from [bibliomantic-mcp](https://github.com/d4nshields/bibliomantic-mcp) (MIT licence), pinned to a commit on jsDelivr.

## Install

```bash
npx -y @mrfentmen/iching-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "iching-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/iching-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_hexagrams` | List all 64 hexagrams with number, name, pinyin, Chinese character and trigrams. |
| `get_hexagram` | Read one hexagram by number (1–64) or name: judgment, image, six lines and commentary where present. |
| `search_hexagrams` | Search names, judgments, images, line texts and commentary for a word or phrase. |

## Notes

- Hexagrams are in King Wen order (1–64).
- `get_hexagram` accepts a number, an English name, pinyin (with or without tone marks) or the Chinese character. A partial name that matches more than one hexagram asks for the number instead.
- The dataset is fetched once per session and cached in memory.
- `search_hexagrams` returns matching hexagrams with a short excerpt around the match; `limit` caps the list (default 10, max 25).

## Data source

- [bibliomantic-mcp hexagrams dataset](https://github.com/d4nshields/bibliomantic-mcp/blob/main/src/bibliomantic_mcp/data/hexagrams.json) — James Legge, *The Yi King* (1882), public domain.

## Licence

MIT
