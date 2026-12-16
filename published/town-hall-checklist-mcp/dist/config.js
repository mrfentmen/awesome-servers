export const config = {
    "name": "town-hall-checklist-mcp",
    "title": "town hall checklist Checklist",
    "description": "Real local JSON analysis of town hall checklist in the Local Government lane. 25 MCP tools, no paywall.",
    "prefix": "civic_town_hall_checklist",
    "entity": "town hall checklist item",
    "categories": [
        {
            "id": "civic",
            "label": "civic",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "town-hall",
            "label": "town-hall",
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
                "civic"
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
            "id": "civic_town_hall_checklist-civic-1",
            "name": "civic primary",
            "category": "civic",
            "tags": [
                "local-government",
                "town",
                "hall"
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
            "id": "civic_town_hall_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "local-government",
                "town",
                "hall"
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
            "id": "civic_town_hall_checklist-town-hall-3",
            "name": "town-hall primary",
            "category": "town-hall",
            "tags": [
                "local-government",
                "town",
                "hall"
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
            "id": "civic_town_hall_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "local-government",
                "town",
                "hall"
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
            "id": "civic_town_hall_checklist-civic-5",
            "name": "civic backup",
            "category": "civic",
            "tags": [
                "local-government",
                "town",
                "hall"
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
            "id": "civic_town_hall_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "local-government",
                "town",
                "hall"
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
            "id": "civic_town_hall_checklist-town-hall-7",
            "name": "town-hall backup",
            "category": "town-hall",
            "tags": [
                "local-government",
                "town",
                "hall"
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
            "id": "civic_town_hall_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "local-government",
                "town",
                "hall"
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
