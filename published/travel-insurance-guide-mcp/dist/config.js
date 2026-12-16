export const config = {
    "name": "travel-insurance-guide-mcp",
    "title": "travel insurance guide Guide",
    "description": "Real local JSON analysis of travel insurance guide in the Travel & Hospitality lane. 25 MCP tools, no paywall.",
    "prefix": "travel_travel_insurance_guide",
    "entity": "travel insurance guide item",
    "categories": [
        {
            "id": "travel",
            "label": "travel",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "travel-insurance",
            "label": "travel-insurance",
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
            "id": "travel_travel_insurance_guide-travel-1",
            "name": "travel primary",
            "category": "travel",
            "tags": [
                "travel-hospitality",
                "travel",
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
            "id": "travel_travel_insurance_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "travel-hospitality",
                "travel",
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
            "id": "travel_travel_insurance_guide-travel-insurance-3",
            "name": "travel-insurance primary",
            "category": "travel-insurance",
            "tags": [
                "travel-hospitality",
                "travel",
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
            "id": "travel_travel_insurance_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "travel-hospitality",
                "travel",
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
            "id": "travel_travel_insurance_guide-travel-5",
            "name": "travel backup",
            "category": "travel",
            "tags": [
                "travel-hospitality",
                "travel",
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
            "id": "travel_travel_insurance_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "travel-hospitality",
                "travel",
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
            "id": "travel_travel_insurance_guide-travel-insurance-7",
            "name": "travel-insurance backup",
            "category": "travel-insurance",
            "tags": [
                "travel-hospitality",
                "travel",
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
            "id": "travel_travel_insurance_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "travel-hospitality",
                "travel",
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
