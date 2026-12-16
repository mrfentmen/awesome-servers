export const config = {
    "name": "wedding-officiant-checklist-mcp",
    "title": "wedding officiant checklist Checklist",
    "description": "Real local JSON analysis of wedding officiant checklist in the Faith & Community Ops lane. 25 MCP tools, no paywall.",
    "prefix": "faith_wedding_officiant_checklist",
    "entity": "wedding officiant checklist item",
    "categories": [
        {
            "id": "faith",
            "label": "faith",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "wedding-officiant",
            "label": "wedding-officiant",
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
                "faith"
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
            "id": "faith_wedding_officiant_checklist-faith-1",
            "name": "faith primary",
            "category": "faith",
            "tags": [
                "faith-community-ops",
                "wedding",
                "officiant"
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
            "id": "faith_wedding_officiant_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "faith-community-ops",
                "wedding",
                "officiant"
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
            "id": "faith_wedding_officiant_checklist-wedding-officiant-3",
            "name": "wedding-officiant primary",
            "category": "wedding-officiant",
            "tags": [
                "faith-community-ops",
                "wedding",
                "officiant"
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
            "id": "faith_wedding_officiant_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "faith-community-ops",
                "wedding",
                "officiant"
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
            "id": "faith_wedding_officiant_checklist-faith-5",
            "name": "faith backup",
            "category": "faith",
            "tags": [
                "faith-community-ops",
                "wedding",
                "officiant"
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
            "id": "faith_wedding_officiant_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "faith-community-ops",
                "wedding",
                "officiant"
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
            "id": "faith_wedding_officiant_checklist-wedding-officiant-7",
            "name": "wedding-officiant backup",
            "category": "wedding-officiant",
            "tags": [
                "faith-community-ops",
                "wedding",
                "officiant"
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
            "id": "faith_wedding_officiant_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "faith-community-ops",
                "wedding",
                "officiant"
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
