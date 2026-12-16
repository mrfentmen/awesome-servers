export const config = {
    "name": "archive-index-guide-mcp",
    "title": "archive index guide Guide",
    "description": "Real local JSON analysis of archive index guide in the Media & Publishing lane. 25 MCP tools, no paywall.",
    "prefix": "media_archive_index_guide",
    "entity": "archive index guide item",
    "categories": [
        {
            "id": "media",
            "label": "media",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "archive-index",
            "label": "archive-index",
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
        "target": 14,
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
            "id": "media_archive_index_guide-media-1",
            "name": "media primary",
            "category": "media",
            "tags": [
                "media-publishing",
                "archive",
                "index"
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
            "id": "media_archive_index_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "media-publishing",
                "archive",
                "index"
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
            "id": "media_archive_index_guide-archive-index-3",
            "name": "archive-index primary",
            "category": "archive-index",
            "tags": [
                "media-publishing",
                "archive",
                "index"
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
            "id": "media_archive_index_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "media-publishing",
                "archive",
                "index"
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
            "id": "media_archive_index_guide-media-5",
            "name": "media backup",
            "category": "media",
            "tags": [
                "media-publishing",
                "archive",
                "index"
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
            "id": "media_archive_index_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "media-publishing",
                "archive",
                "index"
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
            "id": "media_archive_index_guide-archive-index-7",
            "name": "archive-index backup",
            "category": "archive-index",
            "tags": [
                "media-publishing",
                "archive",
                "index"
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
            "id": "media_archive_index_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "media-publishing",
                "archive",
                "index"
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
