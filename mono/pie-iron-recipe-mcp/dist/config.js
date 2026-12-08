export const config = {
    "name": "pie-iron-recipe-mcp",
    "title": "Pie Iron Recipe Budget",
    "description": "Real local JSON analysis of pie iron recipe in the Pie Iron lane. 25 MCP tools, no paywall.",
    "prefix": "pie_iron_pie_iron_recipe",
    "entity": "pie iron recipe item",
    "categories": [
        {
            "id": "coverage",
            "label": "Coverage",
            "baseline": 2
        },
        {
            "id": "gaps",
            "label": "Gaps",
            "baseline": 2
        },
        {
            "id": "costs",
            "label": "Costs",
            "baseline": 2
        },
        {
            "id": "deadlines",
            "label": "Deadlines",
            "baseline": 2
        }
    ],
    "metric": {
        "id": "service_gap",
        "label": "Days since review",
        "unit": "days",
        "target": 30,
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
                "coverage"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "deadlines"
            ]
        }
    ],
    "sample": [
        {
            "id": "pie_iron_pie_iron_recipe-coverage-1",
            "name": "Coverage primary",
            "category": "coverage",
            "tags": [
                "pie-iron",
                "pie",
                "iron"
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
            "id": "pie_iron_pie_iron_recipe-gaps-2",
            "name": "Gaps primary",
            "category": "gaps",
            "tags": [
                "pie-iron",
                "pie",
                "iron"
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
            "id": "pie_iron_pie_iron_recipe-costs-3",
            "name": "Costs primary",
            "category": "costs",
            "tags": [
                "pie-iron",
                "pie",
                "iron"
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
            "id": "pie_iron_pie_iron_recipe-deadlines-4",
            "name": "Deadlines primary",
            "category": "deadlines",
            "tags": [
                "pie-iron",
                "pie",
                "iron"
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
            "id": "pie_iron_pie_iron_recipe-coverage-5",
            "name": "Coverage backup",
            "category": "coverage",
            "tags": [
                "pie-iron",
                "pie",
                "iron"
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
            "id": "pie_iron_pie_iron_recipe-gaps-6",
            "name": "Gaps backup",
            "category": "gaps",
            "tags": [
                "pie-iron",
                "pie",
                "iron"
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
            "id": "pie_iron_pie_iron_recipe-costs-7",
            "name": "Costs backup",
            "category": "costs",
            "tags": [
                "pie-iron",
                "pie",
                "iron"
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
            "id": "pie_iron_pie_iron_recipe-deadlines-8",
            "name": "Deadlines backup",
            "category": "deadlines",
            "tags": [
                "pie-iron",
                "pie",
                "iron"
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
