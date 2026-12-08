export const config = {
    "name": "newsroom-budget-tracker-mcp",
    "title": "newsroom budget tracker Tracker",
    "description": "Real local JSON analysis of newsroom budget tracker in the Media & Publishing lane. 25 MCP tools, no paywall.",
    "prefix": "media_newsroom_budget_tracker",
    "entity": "newsroom budget tracker item",
    "categories": [
        {
            "id": "media",
            "label": "media",
            "baseline": 2
        },
        {
            "id": "tracker",
            "label": "tracker",
            "baseline": 2
        },
        {
            "id": "newsroom-budget",
            "label": "newsroom-budget",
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
        "label": "Days since activity",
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
            "id": "media_newsroom_budget_tracker-media-1",
            "name": "media primary",
            "category": "media",
            "tags": [
                "media-publishing",
                "newsroom",
                "budget"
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
            "id": "media_newsroom_budget_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "media-publishing",
                "newsroom",
                "budget"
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
            "id": "media_newsroom_budget_tracker-newsroom-budget-3",
            "name": "newsroom-budget primary",
            "category": "newsroom-budget",
            "tags": [
                "media-publishing",
                "newsroom",
                "budget"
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
            "id": "media_newsroom_budget_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "media-publishing",
                "newsroom",
                "budget"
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
            "id": "media_newsroom_budget_tracker-media-5",
            "name": "media backup",
            "category": "media",
            "tags": [
                "media-publishing",
                "newsroom",
                "budget"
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
            "id": "media_newsroom_budget_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "media-publishing",
                "newsroom",
                "budget"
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
            "id": "media_newsroom_budget_tracker-newsroom-budget-7",
            "name": "newsroom-budget backup",
            "category": "newsroom-budget",
            "tags": [
                "media-publishing",
                "newsroom",
                "budget"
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
            "id": "media_newsroom_budget_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "media-publishing",
                "newsroom",
                "budget"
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
