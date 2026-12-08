export const config = {
    "name": "podcast-feed-audit-mcp",
    "title": "podcast feed audit Audit",
    "description": "Real local JSON analysis of podcast feed audit in the Media & Publishing lane. 25 MCP tools, no paywall.",
    "prefix": "media_podcast_feed_audit",
    "entity": "podcast feed audit item",
    "categories": [
        {
            "id": "media",
            "label": "media",
            "baseline": 2
        },
        {
            "id": "audit",
            "label": "audit",
            "baseline": 2
        },
        {
            "id": "podcast-feed",
            "label": "podcast-feed",
            "baseline": 2
        },
        {
            "id": "mcp",
            "label": "mcp",
            "baseline": 2
        }
    ],
    "metric": {
        "id": "service_gap",
        "label": "Days since review",
        "unit": "days",
        "target": 7,
        "direction": "lower"
    },
    "target": {
        "maxItems": 30,
        "budget": 700,
        "coverage": 0.75,
        "expiryDays": 45
    },
    "dependencies": [
        {
            "id": "core",
            "label": "Core records",
            "categories": [
                "media"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "mcp"
            ]
        }
    ],
    "sample": [
        {
            "id": "media_podcast_feed_audit-media-1",
            "name": "media primary",
            "category": "media",
            "tags": [
                "media-publishing",
                "podcast",
                "feed"
            ],
            "cost": 20,
            "quantity": 1,
            "acquired": "2026-01-15",
            "lastUsed": "2026-10-15",
            "expires": "2026-12-15",
            "condition": "good",
            "notes": "Baseline entry; replace with your own data."
        },
        {
            "id": "media_podcast_feed_audit-audit-2",
            "name": "audit primary",
            "category": "audit",
            "tags": [
                "media-publishing",
                "podcast",
                "feed"
            ],
            "cost": 35,
            "quantity": 2,
            "acquired": "2026-01-15",
            "lastUsed": "2026-10-15",
            "expires": "2026-12-29",
            "condition": "good",
            "notes": "Baseline entry; replace with your own data."
        },
        {
            "id": "media_podcast_feed_audit-podcast-feed-3",
            "name": "podcast-feed primary",
            "category": "podcast-feed",
            "tags": [
                "media-publishing",
                "podcast",
                "feed"
            ],
            "cost": 50,
            "quantity": 3,
            "acquired": "2026-01-15",
            "lastUsed": "2026-10-15",
            "expires": "2027-01-12",
            "condition": "fair",
            "notes": "Baseline entry; replace with your own data."
        },
        {
            "id": "media_podcast_feed_audit-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "media-publishing",
                "podcast",
                "feed"
            ],
            "cost": 65,
            "quantity": 4,
            "acquired": "2026-01-15",
            "lastUsed": "2026-10-15",
            "expires": "2027-01-26",
            "condition": "new",
            "notes": "Baseline entry; replace with your own data."
        },
        {
            "id": "media_podcast_feed_audit-media-5",
            "name": "media backup",
            "category": "media",
            "tags": [
                "media-publishing",
                "podcast",
                "feed"
            ],
            "cost": 80,
            "quantity": 1,
            "acquired": "2026-01-15",
            "lastUsed": "2026-10-15",
            "expires": "2027-02-09",
            "condition": "good",
            "notes": "Baseline entry; replace with your own data."
        },
        {
            "id": "media_podcast_feed_audit-audit-6",
            "name": "audit backup",
            "category": "audit",
            "tags": [
                "media-publishing",
                "podcast",
                "feed"
            ],
            "cost": 95,
            "quantity": 2,
            "acquired": "2026-01-15",
            "lastUsed": "2026-10-15",
            "expires": "2027-02-23",
            "condition": "good",
            "notes": "Baseline entry; replace with your own data."
        },
        {
            "id": "media_podcast_feed_audit-podcast-feed-7",
            "name": "podcast-feed backup",
            "category": "podcast-feed",
            "tags": [
                "media-publishing",
                "podcast",
                "feed"
            ],
            "cost": 110,
            "quantity": 3,
            "acquired": "2026-01-15",
            "lastUsed": "2026-10-15",
            "expires": "2027-03-09",
            "condition": "fair",
            "notes": "Baseline entry; replace with your own data."
        },
        {
            "id": "media_podcast_feed_audit-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "media-publishing",
                "podcast",
                "feed"
            ],
            "cost": 125,
            "quantity": 4,
            "acquired": "2026-01-15",
            "lastUsed": "2026-10-15",
            "expires": "2027-03-23",
            "condition": "new",
            "notes": "Baseline entry; replace with your own data."
        }
    ]
};
