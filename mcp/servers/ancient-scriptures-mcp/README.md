# Ancient Scriptures MCP

Ancient and world scriptures in public-domain English translations: the Poetic Edda, Prose Edda, Egyptian Book of the Dead, Aztec hymns, Hesiod and the Homeric Hymns — read and search. Keyless — no signup, no API key, no environment variables.

Texts and search come from the public [urantia.dev](https://api.urantia.dev) scriptures API.

## Install

```bash
npx -y @mrfentmen/ancient-scriptures-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "ancient-scriptures-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/ancient-scriptures-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_texts` | List the six texts, their authors, translators and notes. |
| `get_text` | Read a text: give a text id and a division number, or omit the division to see its divisions and metadata. |
| `search_text` | Find a word or phrase in one text or in all six. |

## Texts

| Text id | Title | Translator | Divisions |
|---|---|---|---|
| `poetic-edda` | The Poetic Edda | Henry Adams Bellows (1923) | 35 poems |
| `prose-edda` | The Prose Edda | Arthur Gilchrist Brodeur (1916) | 3 parts |
| `book-of-the-dead` | The Egyptian Book of the Dead | Renouf & Naville (1904) | 169 chapters |
| `aztec-hymns` | Rig Veda Americanus: Aztec Hymns | Daniel G. Brinton (1890) | 20 hymns |
| `hesiod` | Hesiod: Theogony and Works and Days | Hugh G. Evelyn-White (1914) | 2 poems |
| `homeric-hymns` | The Homeric Hymns | Hugh G. Evelyn-White (1914) | 33 hymns |

## Notes

- Replies are fetched live and cached in memory for the session.
- Long divisions (for example a Prose Edda part or a Book of the Dead chapter) are capped at about 18,000 characters with a truncation note; use `search_text` to locate passages.
- `search_text` returns passages from the urantia.dev index. It searches one text at a time when `work` is set, or all six when omitted.

## Data source

- [urantia.dev scriptures API](https://api.urantia.dev/scriptures)

## Licence

MIT
