export const config = {
    "name": "rv-park-planner-mcp",
    "title": "rv park planner Planner",
    "description": "Real local JSON analysis of rv park planner in the Fishing Hunting Camping lane. 25 MCP tools, no paywall.",
    "prefix": "outdoors_rv_park_planner",
    "entity": "rv park planner item",
    "categories": [
        {
            "id": "outdoors",
            "label": "outdoors",
            "baseline": 2
        },
        {
            "id": "planner",
            "label": "planner",
            "baseline": 2
        },
        {
            "id": "rv-park",
            "label": "rv-park",
            "baseline": 2
        },
        {
            "id": "mcp",
            "label": "mcp",
            "baseline": 2
        }
    ],
    "metric": {
        "id": "days_to_expiry",
        "label": "Days to deadline",
        "unit": "days",
        "target": 30,
        "direction": "higher"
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
                "outdoors"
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
            "id": "outdoors_rv_park_planner-outdoors-1",
            "name": "outdoors primary",
            "category": "outdoors",
            "tags": [
                "fishing-hunting-camping",
                "rv",
                "park"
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
            "id": "outdoors_rv_park_planner-planner-2",
            "name": "planner primary",
            "category": "planner",
            "tags": [
                "fishing-hunting-camping",
                "rv",
                "park"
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
            "id": "outdoors_rv_park_planner-rv-park-3",
            "name": "rv-park primary",
            "category": "rv-park",
            "tags": [
                "fishing-hunting-camping",
                "rv",
                "park"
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
            "id": "outdoors_rv_park_planner-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "fishing-hunting-camping",
                "rv",
                "park"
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
            "id": "outdoors_rv_park_planner-outdoors-5",
            "name": "outdoors backup",
            "category": "outdoors",
            "tags": [
                "fishing-hunting-camping",
                "rv",
                "park"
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
            "id": "outdoors_rv_park_planner-planner-6",
            "name": "planner backup",
            "category": "planner",
            "tags": [
                "fishing-hunting-camping",
                "rv",
                "park"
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
            "id": "outdoors_rv_park_planner-rv-park-7",
            "name": "rv-park backup",
            "category": "rv-park",
            "tags": [
                "fishing-hunting-camping",
                "rv",
                "park"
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
            "id": "outdoors_rv_park_planner-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "fishing-hunting-camping",
                "rv",
                "park"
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
