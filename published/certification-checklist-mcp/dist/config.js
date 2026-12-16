export const config = {
    "name": "certification-checklist-mcp",
    "title": "certification checklist Checklist",
    "description": "Real local JSON analysis of certification checklist in the Tutoring & Online Learning lane. 25 MCP tools, no paywall.",
    "prefix": "edtech_certification_checklist",
    "entity": "certification checklist item",
    "categories": [
        {
            "id": "edtech",
            "label": "edtech",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "certification",
            "label": "certification",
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
                "edtech"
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
            "id": "edtech_certification_checklist-edtech-1",
            "name": "edtech primary",
            "category": "edtech",
            "tags": [
                "tutoring-online-learning",
                "certification",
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
            "id": "edtech_certification_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "tutoring-online-learning",
                "certification",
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
            "id": "edtech_certification_checklist-certification-3",
            "name": "certification primary",
            "category": "certification",
            "tags": [
                "tutoring-online-learning",
                "certification",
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
            "id": "edtech_certification_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "tutoring-online-learning",
                "certification",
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
            "id": "edtech_certification_checklist-edtech-5",
            "name": "edtech backup",
            "category": "edtech",
            "tags": [
                "tutoring-online-learning",
                "certification",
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
            "id": "edtech_certification_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "tutoring-online-learning",
                "certification",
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
            "id": "edtech_certification_checklist-certification-7",
            "name": "certification backup",
            "category": "certification",
            "tags": [
                "tutoring-online-learning",
                "certification",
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
            "id": "edtech_certification_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "tutoring-online-learning",
                "certification",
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
