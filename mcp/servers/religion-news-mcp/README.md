# Religion News MCP

Religion news headlines and full articles from public RSS feeds: Religion News Service (RNS) and Vatican News (English). Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/religion-news-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "religion-news-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/religion-news-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `latest_news` | Latest Religion News Service articles (title, date, author, categories, summary, link). |
| `search_news` | Search RNS through its RSS search feed (`?s=`), returning matching articles. |
| `news_by_category` | Filter the latest RNS articles by a category tag, e.g. `politics`, `islam`, `christianity`. |
| `news_topics` | Category tags with counts across the latest RNS feed. |
| `get_article` | Read the full text of the best-matching RNS article (from the feed's `content:encoded`). |
| `vatican_news` | Latest Vatican News (English) headlines with summaries and links. |

## Notes

- RNS article pages sit behind a bot wall, so `get_article` reads the full text from the RSS feed entry instead. That only works for articles the search feed returns; older articles leave the feed.
- Press-kit posts titled "Media Assets for ..." are skipped in lists.
- `news_by_category` and `news_topics` look at the latest 10 articles in the main feed (the size of the feed).
- The RSS newsletter promo line at the top of RNS article bodies is removed.

## Data sources

- [Religion News Service](https://religionnews.com/) — `https://religionnews.com/feed/` and `https://religionnews.com/feed/?s=<query>`
- [Vatican News](https://www.vaticannews.va/en.html) — `https://www.vaticannews.va/en.rss.xml`

## Licence

MIT
