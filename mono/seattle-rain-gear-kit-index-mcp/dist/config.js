export const config = {
    "name": "seattle-rain-gear-kit-index-mcp",
    "title": "Rain Gear Kit Archive",
    "description": "Real local JSON analysis of rain gear kit in the Seattle lane. 25 MCP tools, no paywall.",
    "prefix": "seattle_seattle_rain_gear_kit_index",
    "entity": "rain gear kit item",
    "categories": [
        {
            "id": "records",
            "label": "Records",
            "baseline": 2
        },
        {
            "id": "tags",
            "label": "Tags",
            "baseline": 2
        },
        {
            "id": "history",
            "label": "History",
            "baseline": 2
        },
        {
            "id": "exports",
            "label": "Exports",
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
                "records"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "exports"
            ]
        }
    ],
    "sample": [
        {
            "id": "seattle_seattle_rain_gear_kit_index-records-1",
            "name": "Records primary",
            "category": "records",
            "tags": [
                "seattle",
                "seattle",
                "rain"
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
            "id": "seattle_seattle_rain_gear_kit_index-tags-2",
            "name": "Tags primary",
            "category": "tags",
            "tags": [
                "seattle",
                "seattle",
                "rain"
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
            "id": "seattle_seattle_rain_gear_kit_index-history-3",
            "name": "History primary",
            "category": "history",
            "tags": [
                "seattle",
                "seattle",
                "rain"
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
            "id": "seattle_seattle_rain_gear_kit_index-exports-4",
            "name": "Exports primary",
            "category": "exports",
            "tags": [
                "seattle",
                "seattle",
                "rain"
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
            "id": "seattle_seattle_rain_gear_kit_index-records-5",
            "name": "Records backup",
            "category": "records",
            "tags": [
                "seattle",
                "seattle",
                "rain"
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
            "id": "seattle_seattle_rain_gear_kit_index-tags-6",
            "name": "Tags backup",
            "category": "tags",
            "tags": [
                "seattle",
                "seattle",
                "rain"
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
            "id": "seattle_seattle_rain_gear_kit_index-history-7",
            "name": "History backup",
            "category": "history",
            "tags": [
                "seattle",
                "seattle",
                "rain"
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
            "id": "seattle_seattle_rain_gear_kit_index-exports-8",
            "name": "Exports backup",
            "category": "exports",
            "tags": [
                "seattle",
                "seattle",
                "rain"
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
