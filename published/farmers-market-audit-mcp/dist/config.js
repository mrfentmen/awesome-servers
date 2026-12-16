export const config = {
    "name": "farmers-market-audit-mcp",
    "title": "farmers market audit Audit",
    "description": "Real local JSON analysis of farmers market audit in the Food & Farm lane. 25 MCP tools, no paywall.",
    "prefix": "food_farmers_market_audit",
    "entity": "farmers market audit item",
    "categories": [
        {
            "id": "food",
            "label": "food",
            "baseline": 2
        },
        {
            "id": "audit",
            "label": "audit",
            "baseline": 2
        },
        {
            "id": "farmers-market",
            "label": "farmers-market",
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
                "food"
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
            "id": "food_farmers_market_audit-food-1",
            "name": "food primary",
            "category": "food",
            "tags": [
                "food-farm",
                "farmers",
                "market"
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
            "id": "food_farmers_market_audit-audit-2",
            "name": "audit primary",
            "category": "audit",
            "tags": [
                "food-farm",
                "farmers",
                "market"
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
            "id": "food_farmers_market_audit-farmers-market-3",
            "name": "farmers-market primary",
            "category": "farmers-market",
            "tags": [
                "food-farm",
                "farmers",
                "market"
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
            "id": "food_farmers_market_audit-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "food-farm",
                "farmers",
                "market"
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
            "id": "food_farmers_market_audit-food-5",
            "name": "food backup",
            "category": "food",
            "tags": [
                "food-farm",
                "farmers",
                "market"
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
            "id": "food_farmers_market_audit-audit-6",
            "name": "audit backup",
            "category": "audit",
            "tags": [
                "food-farm",
                "farmers",
                "market"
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
            "id": "food_farmers_market_audit-farmers-market-7",
            "name": "farmers-market backup",
            "category": "farmers-market",
            "tags": [
                "food-farm",
                "farmers",
                "market"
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
            "id": "food_farmers_market_audit-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "food-farm",
                "farmers",
                "market"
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
