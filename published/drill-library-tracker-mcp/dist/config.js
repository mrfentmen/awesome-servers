export const config = {
    "name": "drill-library-tracker-mcp",
    "title": "drill library tracker Tracker",
    "description": "Real local JSON analysis of drill library tracker in the Sports Coaching lane. 25 MCP tools, no paywall.",
    "prefix": "coach_drill_library_tracker",
    "entity": "drill library tracker item",
    "categories": [
        {
            "id": "coach",
            "label": "coach",
            "baseline": 2
        },
        {
            "id": "tracker",
            "label": "tracker",
            "baseline": 2
        },
        {
            "id": "drill-library",
            "label": "drill-library",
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
                "coach"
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
            "id": "coach_drill_library_tracker-coach-1",
            "name": "coach primary",
            "category": "coach",
            "tags": [
                "sports-coaching",
                "drill",
                "library"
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
            "id": "coach_drill_library_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "sports-coaching",
                "drill",
                "library"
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
            "id": "coach_drill_library_tracker-drill-library-3",
            "name": "drill-library primary",
            "category": "drill-library",
            "tags": [
                "sports-coaching",
                "drill",
                "library"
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
            "id": "coach_drill_library_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "sports-coaching",
                "drill",
                "library"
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
            "id": "coach_drill_library_tracker-coach-5",
            "name": "coach backup",
            "category": "coach",
            "tags": [
                "sports-coaching",
                "drill",
                "library"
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
            "id": "coach_drill_library_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "sports-coaching",
                "drill",
                "library"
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
            "id": "coach_drill_library_tracker-drill-library-7",
            "name": "drill-library backup",
            "category": "drill-library",
            "tags": [
                "sports-coaching",
                "drill",
                "library"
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
            "id": "coach_drill_library_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "sports-coaching",
                "drill",
                "library"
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
