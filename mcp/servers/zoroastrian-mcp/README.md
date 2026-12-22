# Zoroastrian MCP

Read and search the Avesta and related Zoroastrian texts in English: Yasna (with the Gathas), Visperad, Vendidad, 16 Khordeh Avesta Yashts, Sirozas, Afrinagans and fragments. Keyless — no signup, no API key, no environment variables.

Texts come from the public Avesta.org archive (translations from the Sacred Books of the East, public domain).

## Install

```bash
npx -y @mrfentmen/zoroastrian-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "zoroastrian-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/zoroastrian-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_works` | List the 25 works with their ids and chapter ranges. |
| `get_text` | Read one work, or one chapter of it (e.g. `yasna` chapter 28). Without a chapter, returns the chapter list. |
| `search_scriptures` | Find a word or phrase across the core texts (Yasna, Visperad, Vendidad) or one named work. |
| `glossary` | Look up a Zoroastrian term in the Avesta.org glossary (425 entries). |
| `daily_verse` | A Gatha verse picked by date (UTC); the same date gives the same verse. |
| `random_verse` | A random verse from the Gathas. |

## Works

- **Main texts**: `yasna` (0–72), `gathas` (28–34, 43–51, 53), `visperad` (1–23), `vendidad` (1–22)
- **Yashts**: `aban_yasht`, `khwarshed_yasht`, `mah_yasht`, `tishtar_yasht`, `gosh_yasht`, `mihr_yasht`, `srosh_yasht`, `rashn_yasht`, `frawardin_yasht`, `warharan_yasht`, `ram_yasht`, `den_yasht`, `ashi_yasht`, `ashtad_yasht`, `zamyad_yasht`, `vanant_yasht`
- **Khordeh Avesta**: `siroza` (1–2), `afrinagan` (1–4)
- **Fragments**: `aogemadaeca`, `hadhokht_nask`, `afrin_zartusht`

## Notes

- Pages are downloaded once per session and cached in memory (~1 MB for a full core search).
- `search_scriptures` without a `work` reads Yasna, Visperad and all 22 Vendidad chapters; pass `work` to search a Yasht or another work instead.
- Long chapters are cut at 30,000 characters with a note.
- Footnote tables and superscript markers from the HTML pages are removed from the text.

## Data source

[Avesta.org — Zoroastrian Archives](https://avesta.org/) (Joseph H. Peterson). Translations: L. H. Mills (Yasna, Visperad) and James Darmesteter (Vendidad, Yashts, Khordeh Avesta, fragments), Sacred Books of the East, public domain.

## Licence

MIT
