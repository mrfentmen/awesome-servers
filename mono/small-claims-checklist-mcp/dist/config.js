export const config = {
    "name": "small-claims-checklist-mcp",
    "title": "small claims checklist Checklist",
    "description": "Real local JSON analysis of small claims checklist in the Law & Paperwork lane. 25 MCP tools, no paywall.",
    "prefix": "law_small_claims_checklist",
    "entity": "small claims checklist item",
    "categories": [
        {
            "id": "law",
            "label": "law",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "small-claims",
            "label": "small-claims",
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
                "law"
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
            "id": "law_small_claims_checklist-law-1",
            "name": "law primary",
            "category": "law",
            "tags": [
                "law-paperwork",
                "small",
                "claims"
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
            "id": "law_small_claims_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "law-paperwork",
                "small",
                "claims"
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
            "id": "law_small_claims_checklist-small-claims-3",
            "name": "small-claims primary",
            "category": "small-claims",
            "tags": [
                "law-paperwork",
                "small",
                "claims"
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
            "id": "law_small_claims_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "law-paperwork",
                "small",
                "claims"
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
            "id": "law_small_claims_checklist-law-5",
            "name": "law backup",
            "category": "law",
            "tags": [
                "law-paperwork",
                "small",
                "claims"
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
            "id": "law_small_claims_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "law-paperwork",
                "small",
                "claims"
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
            "id": "law_small_claims_checklist-small-claims-7",
            "name": "small-claims backup",
            "category": "small-claims",
            "tags": [
                "law-paperwork",
                "small",
                "claims"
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
            "id": "law_small_claims_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "law-paperwork",
                "small",
                "claims"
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
