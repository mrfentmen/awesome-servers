# Buddhist Scripture MCP

Buddhist scripture in English: the Dhammapada (F. Max Müller translation) and SuttaCentral suttas (Bhikkhu Sujato translation) — read and search. Keyless — no signup, no API key, no environment variables.

The Dhammapada and its search index come from the public [urantia.dev](https://api.urantia.dev) scriptures API. Sutta text and sutta lists come from the public [SuttaCentral](https://suttacentral.net) API.

## Install

```bash
npx -y @mrfentmen/buddhist-scripture-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "buddhist-scripture-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/buddhist-scripture-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_collections` | List the SuttaCentral collections: Dīgha, Majjhima, Saṃyutta, Aṅguttara, Khuddaka Nikāya and the Dhammapada. |
| `list_suttas` | List suttas in one collection (`dn`, `mn`, `sn`, `an`, `kn`, `dhp`), with ids, acronyms and titles. Supports paging. |
| `get_sutta` | Read a sutta in English by SuttaCentral id, e.g. `dn1`, `mn1`, `sn1.1`, `dhp1-20`. |
| `list_dhammapada_chapters` | List the 26 chapters of the Dhammapada with their titles. |
| `get_dhammapada_chapter` | Read one Dhammapada chapter with all its numbered verses. |
| `search_dhammapada` | Find a word or phrase in the Dhammapada. |

## Notes

- Replies are fetched live and cached in memory for the session.
- Long chapters and suttas are capped at about 18,000 characters with a truncation note.
- `get_sutta` uses Bhikkhu Sujato's English translation on SuttaCentral. Some SuttaCentral ids are not translated by him; those return a not-found message.
- The Dhammapada here uses the 1881 F. Max Müller translation (414 verses in 26 chapters), while SuttaCentral's `dhp` collection follows the Pali 423-verse numbering.

## Data sources

- [urantia.dev scriptures API](https://api.urantia.dev/scriptures) — Dhammapada
- [SuttaCentral API](https://suttacentral.net/api) — sutta lists, titles and translations

## Licence

MIT
