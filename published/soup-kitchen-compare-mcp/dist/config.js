export const config = {
    "name": "soup-kitchen-compare-mcp",
    "title": "soup kitchen compare Compare",
    "description": "Real local JSON analysis of soup kitchen compare in the Food & Farm lane. 25 MCP tools, no paywall.",
    "prefix": "food_soup_kitchen_compare",
    "entity": "soup kitchen compare item",
    "categories": [
        {
            "id": "food",
            "label": "food",
            "baseline": 2
        },
        {
            "id": "compare",
            "label": "compare",
            "baseline": 2
        },
        {
            "id": "soup-kitchen",
            "label": "soup-kitchen",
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
            "id": "food_soup_kitchen_compare-food-1",
            "name": "food primary",
            "category": "food",
            "tags": [
                "food-farm",
                "soup",
                "kitchen"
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
            "id": "food_soup_kitchen_compare-compare-2",
            "name": "compare primary",
            "category": "compare",
            "tags": [
                "food-farm",
                "soup",
                "kitchen"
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
            "id": "food_soup_kitchen_compare-soup-kitchen-3",
            "name": "soup-kitchen primary",
            "category": "soup-kitchen",
            "tags": [
                "food-farm",
                "soup",
                "kitchen"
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
            "id": "food_soup_kitchen_compare-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "food-farm",
                "soup",
                "kitchen"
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
            "id": "food_soup_kitchen_compare-food-5",
            "name": "food backup",
            "category": "food",
            "tags": [
                "food-farm",
                "soup",
                "kitchen"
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
            "id": "food_soup_kitchen_compare-compare-6",
            "name": "compare backup",
            "category": "compare",
            "tags": [
                "food-farm",
                "soup",
                "kitchen"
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
            "id": "food_soup_kitchen_compare-soup-kitchen-7",
            "name": "soup-kitchen backup",
            "category": "soup-kitchen",
            "tags": [
                "food-farm",
                "soup",
                "kitchen"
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
            "id": "food_soup_kitchen_compare-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "food-farm",
                "soup",
                "kitchen"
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
