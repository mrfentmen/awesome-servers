export const config = {
    "name": "campground-tracker-mcp",
    "title": "campground tracker Tracker",
    "description": "Real local JSON analysis of campground tracker in the Fishing Hunting Camping lane. 25 MCP tools, no paywall.",
    "prefix": "outdoors_campground_tracker",
    "entity": "campground tracker item",
    "categories": [
        {
            "id": "outdoors",
            "label": "outdoors",
            "baseline": 2
        },
        {
            "id": "tracker",
            "label": "tracker",
            "baseline": 2
        },
        {
            "id": "campground",
            "label": "campground",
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
            "id": "outdoors_campground_tracker-outdoors-1",
            "name": "outdoors primary",
            "category": "outdoors",
            "tags": [
                "fishing-hunting-camping",
                "campground",
                "tracker"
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
            "id": "outdoors_campground_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "fishing-hunting-camping",
                "campground",
                "tracker"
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
            "id": "outdoors_campground_tracker-campground-3",
            "name": "campground primary",
            "category": "campground",
            "tags": [
                "fishing-hunting-camping",
                "campground",
                "tracker"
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
            "id": "outdoors_campground_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "fishing-hunting-camping",
                "campground",
                "tracker"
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
            "id": "outdoors_campground_tracker-outdoors-5",
            "name": "outdoors backup",
            "category": "outdoors",
            "tags": [
                "fishing-hunting-camping",
                "campground",
                "tracker"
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
            "id": "outdoors_campground_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "fishing-hunting-camping",
                "campground",
                "tracker"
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
            "id": "outdoors_campground_tracker-campground-7",
            "name": "campground backup",
            "category": "campground",
            "tags": [
                "fishing-hunting-camping",
                "campground",
                "tracker"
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
            "id": "outdoors_campground_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "fishing-hunting-camping",
                "campground",
                "tracker"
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
