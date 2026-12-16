export const config = {
    "name": "basketball-camp-guide-mcp",
    "title": "basketball camp guide Guide",
    "description": "Real local JSON analysis of basketball camp guide in the Youth & Amateur Sports lane. 25 MCP tools, no paywall.",
    "prefix": "youthsports_basketball_camp_guide",
    "entity": "basketball camp guide item",
    "categories": [
        {
            "id": "youthsports",
            "label": "youthsports",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "basketball-camp",
            "label": "basketball-camp",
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
                "youthsports"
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
            "id": "youthsports_basketball_camp_guide-youthsports-1",
            "name": "youthsports primary",
            "category": "youthsports",
            "tags": [
                "youth-amateur-sports",
                "basketball",
                "camp"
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
            "id": "youthsports_basketball_camp_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "youth-amateur-sports",
                "basketball",
                "camp"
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
            "id": "youthsports_basketball_camp_guide-basketball-camp-3",
            "name": "basketball-camp primary",
            "category": "basketball-camp",
            "tags": [
                "youth-amateur-sports",
                "basketball",
                "camp"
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
            "id": "youthsports_basketball_camp_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "youth-amateur-sports",
                "basketball",
                "camp"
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
            "id": "youthsports_basketball_camp_guide-youthsports-5",
            "name": "youthsports backup",
            "category": "youthsports",
            "tags": [
                "youth-amateur-sports",
                "basketball",
                "camp"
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
            "id": "youthsports_basketball_camp_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "youth-amateur-sports",
                "basketball",
                "camp"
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
            "id": "youthsports_basketball_camp_guide-basketball-camp-7",
            "name": "basketball-camp backup",
            "category": "basketball-camp",
            "tags": [
                "youth-amateur-sports",
                "basketball",
                "camp"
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
            "id": "youthsports_basketball_camp_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "youth-amateur-sports",
                "basketball",
                "camp"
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
