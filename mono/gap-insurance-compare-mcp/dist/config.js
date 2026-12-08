export const config = {
    "name": "gap-insurance-compare-mcp",
    "title": "gap-insurance compare Compare",
    "description": "Real local JSON analysis of gap-insurance compare in the Auto Buying & Ownership lane. 25 MCP tools, no paywall.",
    "prefix": "auto_gap_insurance_compare",
    "entity": "gap-insurance compare item",
    "categories": [
        {
            "id": "auto",
            "label": "auto",
            "baseline": 2
        },
        {
            "id": "compare",
            "label": "compare",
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
            "id": "auto_gap_insurance_compare-auto-1",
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
            "id": "auto_gap_insurance_compare-compare-2",
            "name": "compare primary",
            "category": "compare",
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
            "id": "auto_gap_insurance_compare-gap-insurance-3",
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
            "id": "auto_gap_insurance_compare-mcp-4",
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
            "id": "auto_gap_insurance_compare-auto-5",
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
            "id": "auto_gap_insurance_compare-compare-6",
            "name": "compare backup",
            "category": "compare",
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
            "id": "auto_gap_insurance_compare-gap-insurance-7",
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
            "id": "auto_gap_insurance_compare-mcp-8",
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
