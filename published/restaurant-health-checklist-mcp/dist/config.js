export const config = {
    "name": "restaurant-health-checklist-mcp",
    "title": "restaurant health checklist Checklist",
    "description": "Real local JSON analysis of restaurant health checklist in the Food & Farm lane. 25 MCP tools, no paywall.",
    "prefix": "food_restaurant_health_checklist",
    "entity": "restaurant health checklist item",
    "categories": [
        {
            "id": "food",
            "label": "food",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "restaurant-health",
            "label": "restaurant-health",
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
            "id": "food_restaurant_health_checklist-food-1",
            "name": "food primary",
            "category": "food",
            "tags": [
                "food-farm",
                "restaurant",
                "health"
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
            "id": "food_restaurant_health_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "food-farm",
                "restaurant",
                "health"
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
            "id": "food_restaurant_health_checklist-restaurant-health-3",
            "name": "restaurant-health primary",
            "category": "restaurant-health",
            "tags": [
                "food-farm",
                "restaurant",
                "health"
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
            "id": "food_restaurant_health_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "food-farm",
                "restaurant",
                "health"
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
            "id": "food_restaurant_health_checklist-food-5",
            "name": "food backup",
            "category": "food",
            "tags": [
                "food-farm",
                "restaurant",
                "health"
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
            "id": "food_restaurant_health_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "food-farm",
                "restaurant",
                "health"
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
            "id": "food_restaurant_health_checklist-restaurant-health-7",
            "name": "restaurant-health backup",
            "category": "restaurant-health",
            "tags": [
                "food-farm",
                "restaurant",
                "health"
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
            "id": "food_restaurant_health_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "food-farm",
                "restaurant",
                "health"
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
