# Hadith & Tafsir MCP

Hadith collections in English and Quran tafsir: list collections, read a hadith by number, search one collection, list English tafsirs and read tafsir for any verse. Keyless — no signup, no API key, no environment variables.

Hadith text comes from the public [fawazahmed0 hadith-api](https://github.com/fawazahmed0/hadith-api) on jsDelivr. Tafsir comes from the public [quran.com API v4](https://api.quran.com).

## Install

```bash
npx -y @mrfentmen/hadith-tafsir-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "hadith-tafsir-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/hadith-tafsir-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_hadith_collections` | List the 10 hadith collections with English editions and their ids. |
| `get_hadith` | Read one hadith: give a collection id and hadith number. |
| `search_hadith` | Find a word or phrase in one collection's English text (all words must match). |
| `list_tafsirs` | List the English tafsirs on quran.com with their ids and authors. |
| `get_tafsir` | Read tafsir for a verse key like `1:1` or `2:255`; defaults to Ibn Kathir Abridged (id 169). |

## Hadith collections

| Id | Collection |
|---|---|
| `bukhari` | Sahih al Bukhari |
| `muslim` | Sahih Muslim |
| `abudawud` | Sunan Abu Dawud |
| `tirmidhi` | Jami At Tirmidhi |
| `nasai` | Sunan an Nasai |
| `ibnmajah` | Sunan Ibn Majah |
| `malik` | Muwatta Malik |
| `nawawi` | Forty Hadith of an-Nawawi |
| `qudsi` | Forty Hadith Qudsi |
| `dehlawi` | Forty Hadith of Shah Waliullah Dehlawi |

## Notes

- The first `get_hadith` or `search_hadith` for a collection downloads that collection's full English edition once (Sahih al Bukhari is about 4.8 MB) and caches it in memory for the session. Later calls for the same collection are instant.
- Some collections have gaps in their hadith numbering. A missing number returns a clear error and points to `search_hadith`.
- `search_hadith` searches one collection at a time and defaults to `bukhari`.
- Tafsir text is HTML on quran.com; the server converts it to plain text and caps replies at about 18,000 characters with a truncation note. Long tafsirs such as Ibn Kathir on 1:1 are longer than the cap; the source URL is included so the full text can be opened.
- Verse keys must be `surah:ayah` with surah 1–114 and ayah 1–286. The API returns a clear not-found message for verse keys outside a surah's real length.

## Data sources

- [fawazahmed0/hadith-api](https://github.com/fawazahmed0/hadith-api) (jsDelivr CDN)
- [quran.com API v4](https://api.quran.com) — tafsirs and resources

## Licence

MIT
