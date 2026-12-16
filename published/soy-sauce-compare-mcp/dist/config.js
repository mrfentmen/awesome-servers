export const config = {
    "name": "soy-sauce-compare-mcp",
    "title": "Soy Sauce Compare Audit",
    "description": "Real local JSON analysis of soy sauce compare in the Dumpling House lane. 25 MCP tools, no paywall.",
    "prefix": "dumpling_house_soy_sauce_compare",
    "entity": "soy sauce compare item",
    "categories": [
        {
            "id": "steps",
            "label": "Steps",
            "baseline": 2
        },
        {
            "id": "tools",
            "label": "Tools",
            "baseline": 2
        },
        {
            "id": "parts",
            "label": "Parts",
            "baseline": 2
        },
        {
            "id": "safety",
            "label": "Safety",
            "baseline": 2
        }
    ],
    "metric": {
        "id": "service_gap",
        "label": "Days since review",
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
                "steps"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "safety"
            ]
        }
    ],
    "sample": [
        {
            "id": "dumpling_house_soy_sauce_compare-steps-1",
            "name": "Steps primary",
            "category": "steps",
            "tags": [
                "dumpling-house",
                "soy",
                "sauce"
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
            "id": "dumpling_house_soy_sauce_compare-tools-2",
            "name": "Tools primary",
            "category": "tools",
            "tags": [
                "dumpling-house",
                "soy",
                "sauce"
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
            "id": "dumpling_house_soy_sauce_compare-parts-3",
            "name": "Parts primary",
            "category": "parts",
            "tags": [
                "dumpling-house",
                "soy",
                "sauce"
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
            "id": "dumpling_house_soy_sauce_compare-safety-4",
            "name": "Safety primary",
            "category": "safety",
            "tags": [
                "dumpling-house",
                "soy",
                "sauce"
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
            "id": "dumpling_house_soy_sauce_compare-steps-5",
            "name": "Steps backup",
            "category": "steps",
            "tags": [
                "dumpling-house",
                "soy",
                "sauce"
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
            "id": "dumpling_house_soy_sauce_compare-tools-6",
            "name": "Tools backup",
            "category": "tools",
            "tags": [
                "dumpling-house",
                "soy",
                "sauce"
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
            "id": "dumpling_house_soy_sauce_compare-parts-7",
            "name": "Parts backup",
            "category": "parts",
            "tags": [
                "dumpling-house",
                "soy",
                "sauce"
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
            "id": "dumpling_house_soy_sauce_compare-safety-8",
            "name": "Safety backup",
            "category": "safety",
            "tags": [
                "dumpling-house",
                "soy",
                "sauce"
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
