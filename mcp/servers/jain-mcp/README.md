# Jain MCP

Jain texts in English: the Dravyasamgraha, the Âkârâṅga Sûtra, *The Heart of Jainism* and *Outlines of Jainism* — browse texts and sections, and read them. Keyless — no signup, no API key, no environment variables.

Text comes live from the public [Wikisource](https://en.wikisource.org) MediaWiki API.

## Install

```bash
npx -y @mrfentmen/jain-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "jain-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/jain-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_texts` | List the four texts with their credits and section counts. |
| `list_sections` | List the chapters or sections of one text with section numbers. |
| `get_section` | Read one chapter or section of a text. |

## Texts

| Id | Text | Credit | Sections |
|---|---|---|---|
| `dravyasamgraha` | Dravyasamgraha | Nemicandra, translated by Sarat Chandra Ghoshal (1917) | 1 (complete text) |
| `acaranga-sutra` | Âkârâṅga Sûtra | translated by Hermann Jacobi (1884) | 1 — Book 1, Lecture 1: Knowledge of the Weapon |
| `heart-of-jainism` | The Heart of Jainism | Alice Margaret Sinclair Stevenson (1915) | 17 — Chapters 1–16 and Appendix |
| `outlines-of-jainism` | Outlines of Jainism | Jagmanderlal Jaini (1916) | 15 — introduction, Parts 1–2, appendices |

## Notes

- The Wikisource transcription of the Sacred Books of the East, vol. 22, currently has only Book 1, Lecture 1 of the Âkârâṅga Sûtra; the rest of the volume is not yet transcribed there. The Dravyasamgraha is present in full, and the two classic studies cover Jain doctrine and history in full.
- Replies are fetched live and cached in memory for the session.
- Long sections are capped at about 18,000 characters with a truncation note; the source URL is included so the full text can be opened.
- The server strips Wikisource page headers, navigation, footnote markers and licence footers before returning text.

## Data source

- [Wikisource — Dravyasamgraha](https://en.wikisource.org/wiki/Dravyasamgraha)
- [Wikisource — Sacred Books of the East, Volume 22](https://en.wikisource.org/wiki/Sacred_Books_of_the_East/Volume_22)
- [Wikisource — The Heart of Jainism](https://en.wikisource.org/wiki/The_Heart_of_Jainism)
- [Wikisource — Outlines of Jainism](https://en.wikisource.org/wiki/Outlines_of_Jainism)

## Licence

MIT
