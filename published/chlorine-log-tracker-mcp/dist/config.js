export const config = {
    "name": "chlorine-log-tracker-mcp",
    "title": "chlorine log tracker Tracker",
    "description": "Real local JSON analysis of chlorine log tracker in the Water & Waste lane. 25 MCP tools, no paywall.",
    "prefix": "util_chlorine_log_tracker",
    "entity": "chlorine log tracker item",
    "categories": [
        {
            "id": "util",
            "label": "util",
            "baseline": 2
        },
        {
            "id": "tracker",
            "label": "tracker",
            "baseline": 2
        },
        {
            "id": "chlorine-log",
            "label": "chlorine-log",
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
                "util"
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
            "id": "util_chlorine_log_tracker-util-1",
            "name": "util primary",
            "category": "util",
            "tags": [
                "water-waste",
                "chlorine",
                "log"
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
            "id": "util_chlorine_log_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "water-waste",
                "chlorine",
                "log"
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
            "id": "util_chlorine_log_tracker-chlorine-log-3",
            "name": "chlorine-log primary",
            "category": "chlorine-log",
            "tags": [
                "water-waste",
                "chlorine",
                "log"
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
            "id": "util_chlorine_log_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "water-waste",
                "chlorine",
                "log"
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
            "id": "util_chlorine_log_tracker-util-5",
            "name": "util backup",
            "category": "util",
            "tags": [
                "water-waste",
                "chlorine",
                "log"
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
            "id": "util_chlorine_log_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "water-waste",
                "chlorine",
                "log"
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
            "id": "util_chlorine_log_tracker-chlorine-log-7",
            "name": "chlorine-log backup",
            "category": "chlorine-log",
            "tags": [
                "water-waste",
                "chlorine",
                "log"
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
            "id": "util_chlorine_log_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "water-waste",
                "chlorine",
                "log"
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
