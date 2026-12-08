export const config = {
    "name": "plumber-checklist-mcp",
    "title": "plumber checklist Checklist",
    "description": "Real local JSON analysis of plumber checklist in the Home Services & Moving lane. 25 MCP tools, no paywall.",
    "prefix": "homeservices_plumber_checklist",
    "entity": "plumber checklist item",
    "categories": [
        {
            "id": "homeservices",
            "label": "homeservices",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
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
            "id": "homeservices_plumber_checklist-homeservices-1",
            "name": "homeservices primary",
            "category": "homeservices",
            "tags": [
                "home-services-moving",
                "plumber",
                "checklist"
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
            "id": "homeservices_plumber_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "home-services-moving",
                "plumber",
                "checklist"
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
            "id": "homeservices_plumber_checklist-plumber-3",
            "name": "plumber primary",
            "category": "plumber",
            "tags": [
                "home-services-moving",
                "plumber",
                "checklist"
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
            "id": "homeservices_plumber_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "home-services-moving",
                "plumber",
                "checklist"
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
            "id": "homeservices_plumber_checklist-homeservices-5",
            "name": "homeservices backup",
            "category": "homeservices",
            "tags": [
                "home-services-moving",
                "plumber",
                "checklist"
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
            "id": "homeservices_plumber_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "home-services-moving",
                "plumber",
                "checklist"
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
            "id": "homeservices_plumber_checklist-plumber-7",
            "name": "plumber backup",
            "category": "plumber",
            "tags": [
                "home-services-moving",
                "plumber",
                "checklist"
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
            "id": "homeservices_plumber_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "home-services-moving",
                "plumber",
                "checklist"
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
