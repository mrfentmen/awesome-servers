export const config = {
    "name": "plumber-tracker-mcp",
    "title": "plumber tracker Tracker",
    "description": "Real local JSON analysis of plumber tracker in the Home Services & Moving lane. 25 MCP tools, no paywall.",
    "prefix": "homeservices_plumber_tracker",
    "entity": "plumber tracker item",
    "categories": [
        {
            "id": "homeservices",
            "label": "homeservices",
            "baseline": 2
        },
        {
            "id": "tracker",
            "label": "tracker",
            "baseline": 2
        },
        {
            "id": "plumber",
            "label": "plumber",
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
                "homeservices"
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
            "id": "homeservices_plumber_tracker-homeservices-1",
            "name": "homeservices primary",
            "category": "homeservices",
            "tags": [
                "home-services-moving",
                "plumber",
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
            "id": "homeservices_plumber_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "home-services-moving",
                "plumber",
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
            "id": "homeservices_plumber_tracker-plumber-3",
            "name": "plumber primary",
            "category": "plumber",
            "tags": [
                "home-services-moving",
                "plumber",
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
            "id": "homeservices_plumber_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "home-services-moving",
                "plumber",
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
            "id": "homeservices_plumber_tracker-homeservices-5",
            "name": "homeservices backup",
            "category": "homeservices",
            "tags": [
                "home-services-moving",
                "plumber",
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
            "id": "homeservices_plumber_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "home-services-moving",
                "plumber",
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
            "id": "homeservices_plumber_tracker-plumber-7",
            "name": "plumber backup",
            "category": "plumber",
            "tags": [
                "home-services-moving",
                "plumber",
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
            "id": "homeservices_plumber_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "home-services-moving",
                "plumber",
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
