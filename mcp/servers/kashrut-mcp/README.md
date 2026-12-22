# Kashrut MCP

Kashrut (Jewish dietary law): read and search Mishneh Torah, Forbidden Foods (Hilchot Ma'achalot Asurot) in English, and check food labels by barcode on Open Food Facts. Keyless — no signup, no API key, no environment variables.

Texts come from the public [Sefaria](https://www.sefaria.org) API (Mishneh Torah, Forbidden Foods, 17 chapters). Product data comes from [Open Food Facts](https://world.openfoodfacts.org).

## Install

```bash
npx -y @mrfentmen/kashrut-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "kashrut-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/kashrut-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_topics` | List the 17 chapters of Mishneh Torah, Forbidden Foods with their topics. |
| `get_text` | Read a chapter (`"9"`), one halacha (`"9:1"`), or a full ref (`"Mishneh Torah, Forbidden Foods.9.1"`). |
| `search_kashrut` | Search the text (17 chapters) for a word or phrase; returns chapter:halacha references. |
| `check_product` | Look up a barcode on Open Food Facts: product name, brands, labels, whether a Kosher label appears, ingredients, allergens and categories. |

## Notes

- `check_product` is not a kosher ruling. Open Food Facts is crowd-sourced; a "Kosher" label is not proof of certification. Check the hechsher (certifier) on the package.
- A missing barcode or a product without a Kosher label says nothing about whether the food is kosher.
- Chapters and halachot are fetched from Sefaria on demand and cached in memory. The first `search_kashrut` call fetches all 17 chapters (about 424 halachot).
- There is no free-text product search: Open Food Facts' public search does not filter by Kosher label reliably, so only barcode lookup is offered.
- Replies are capped at about 18,000 characters.

## Data sources

- [Sefaria API](https://www.sefaria.org/api) — Mishneh Torah, Forbidden Foods
- [Open Food Facts API](https://world.openfoodfacts.org) — product labels (data © Open Food Facts contributors, ODbL)

## Licence

MIT
