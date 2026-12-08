export const config = {
    "name": "vacation-rental-tracker-mcp",
    "title": "vacation rental tracker Tracker",
    "description": "Real local JSON analysis of vacation rental tracker in the Travel & Hospitality lane. 25 MCP tools, no paywall.",
    "prefix": "travel_vacation_rental_tracker",
    "entity": "vacation rental tracker item",
    "categories": [
        {
            "id": "travel",
            "label": "travel",
            "baseline": 2
        },
        {
            "id": "tracker",
            "label": "tracker",
            "baseline": 2
        },
        {
            "id": "vacation-rental",
            "label": "vacation-rental",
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
                "travel"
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
            "id": "travel_vacation_rental_tracker-travel-1",
            "name": "travel primary",
            "category": "travel",
            "tags": [
                "travel-hospitality",
                "vacation",
                "rental"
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
            "id": "travel_vacation_rental_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "travel-hospitality",
                "vacation",
                "rental"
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
            "id": "travel_vacation_rental_tracker-vacation-rental-3",
            "name": "vacation-rental primary",
            "category": "vacation-rental",
            "tags": [
                "travel-hospitality",
                "vacation",
                "rental"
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
            "id": "travel_vacation_rental_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "travel-hospitality",
                "vacation",
                "rental"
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
            "id": "travel_vacation_rental_tracker-travel-5",
            "name": "travel backup",
            "category": "travel",
            "tags": [
                "travel-hospitality",
                "vacation",
                "rental"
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
            "id": "travel_vacation_rental_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "travel-hospitality",
                "vacation",
                "rental"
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
            "id": "travel_vacation_rental_tracker-vacation-rental-7",
            "name": "vacation-rental backup",
            "category": "vacation-rental",
            "tags": [
                "travel-hospitality",
                "vacation",
                "rental"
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
            "id": "travel_vacation_rental_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "travel-hospitality",
                "vacation",
                "rental"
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
