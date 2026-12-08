export const config = {
    "name": "title-transfer-checklist-mcp",
    "title": "title-transfer checklist Checklist",
    "description": "Real local JSON analysis of title-transfer checklist in the Auto Buying & Ownership lane. 25 MCP tools, no paywall.",
    "prefix": "auto_title_transfer_checklist",
    "entity": "title-transfer checklist item",
    "categories": [
        {
            "id": "auto",
            "label": "auto",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "title-transfer",
            "label": "title-transfer",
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
                "auto"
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
            "id": "auto_title_transfer_checklist-auto-1",
            "name": "auto primary",
            "category": "auto",
            "tags": [
                "auto-buying-ownership",
                "title",
                "transfer"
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
            "id": "auto_title_transfer_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "auto-buying-ownership",
                "title",
                "transfer"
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
            "id": "auto_title_transfer_checklist-title-transfer-3",
            "name": "title-transfer primary",
            "category": "title-transfer",
            "tags": [
                "auto-buying-ownership",
                "title",
                "transfer"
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
            "id": "auto_title_transfer_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "auto-buying-ownership",
                "title",
                "transfer"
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
            "id": "auto_title_transfer_checklist-auto-5",
            "name": "auto backup",
            "category": "auto",
            "tags": [
                "auto-buying-ownership",
                "title",
                "transfer"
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
            "id": "auto_title_transfer_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "auto-buying-ownership",
                "title",
                "transfer"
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
            "id": "auto_title_transfer_checklist-title-transfer-7",
            "name": "title-transfer backup",
            "category": "title-transfer",
            "tags": [
                "auto-buying-ownership",
                "title",
                "transfer"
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
            "id": "auto_title_transfer_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "auto-buying-ownership",
                "title",
                "transfer"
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
