# Chinese Classics MCP

Taoist and Confucian classics: the Tao Te Ching, the Analects of Confucius, Chuang Tzu and the Book of Documents (Shû King) — read divisions and search the text. Keyless — no signup, no API key, no environment variables.

Texts and search come from the public [urantia.dev](https://api.urantia.dev) scriptures API. Translations are public domain: James Legge (Tao Te Ching, Analects, Shû King) and Herbert A. Giles (Chuang Tzu).

## Install

```bash
npx -y @mrfentmen/chinese-classics-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "chinese-classics-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/chinese-classics-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_texts` | List the four texts, their authors, translators and notes. |
| `get_text` | Read a classic: give a text id and a division number, or omit the division to see its divisions. |
| `search_text` | Find a word or phrase in one text or in all four. |

## Texts

| Text id | Title | Divisions |
|---|---|---|
| `tao-te-ching` | The Tao Te Ching (James Legge, 1891) | 81 chapters |
| `analects` | The Analects of Confucius (James Legge, 1861) | 20 books |
| `chuang-tzu` | Chuang Tzu (Herbert A. Giles, 1889) | 33 chapters |
| `shu-king` | The Shû King, Book of Documents (James Legge, 1879) | 5 parts |

## Notes

- Replies are fetched live and cached in memory for the session. Long divisions are capped at about 18,000 characters.
- `search_text` returns passages from the urantia.dev index; the same text may use different wording from the translation read by `get_text` only if the source changes its edition.

## Data source

- [urantia.dev scriptures API](https://api.urantia.dev/scriptures)

## Licence

MIT
