export const config = {
    "name": "gap-insurance-guide-mcp",
    "title": "gap-insurance guide Guide",
    "description": "Real local JSON analysis of gap-insurance guide in the Auto Buying & Ownership lane. 25 MCP tools, no paywall.",
    "prefix": "auto_gap_insurance_guide",
    "entity": "gap-insurance guide item",
    "categories": [
        {
            "id": "auto",
            "label": "auto",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "gap-insurance",
            "label": "gap-insurance",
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
            "id": "auto_gap_insurance_guide-auto-1",
            "name": "auto primary",
            "category": "auto",
            "tags": [
                "auto-buying-ownership",
                "gap",
                "insurance"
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
            "id": "auto_gap_insurance_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "auto-buying-ownership",
                "gap",
                "insurance"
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
            "id": "auto_gap_insurance_guide-gap-insurance-3",
            "name": "gap-insurance primary",
            "category": "gap-insurance",
            "tags": [
                "auto-buying-ownership",
                "gap",
                "insurance"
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
            "id": "auto_gap_insurance_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "auto-buying-ownership",
                "gap",
                "insurance"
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
            "id": "auto_gap_insurance_guide-auto-5",
            "name": "auto backup",
            "category": "auto",
            "tags": [
                "auto-buying-ownership",
                "gap",
                "insurance"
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
            "id": "auto_gap_insurance_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "auto-buying-ownership",
                "gap",
                "insurance"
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
            "id": "auto_gap_insurance_guide-gap-insurance-7",
            "name": "gap-insurance backup",
            "category": "gap-insurance",
            "tags": [
                "auto-buying-ownership",
                "gap",
                "insurance"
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
            "id": "auto_gap_insurance_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "auto-buying-ownership",
                "gap",
                "insurance"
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
