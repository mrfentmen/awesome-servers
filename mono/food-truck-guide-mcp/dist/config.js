export const config = {
    "name": "food-truck-guide-mcp",
    "title": "food truck guide Guide",
    "description": "Real local JSON analysis of food truck guide in the Food & Farm lane. 25 MCP tools, no paywall.",
    "prefix": "food_food_truck_guide",
    "entity": "food truck guide item",
    "categories": [
        {
            "id": "food",
            "label": "food",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "food-truck",
            "label": "food-truck",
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
            "id": "food_food_truck_guide-food-1",
            "name": "food primary",
            "category": "food",
            "tags": [
                "food-farm",
                "food",
                "truck"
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
            "id": "food_food_truck_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "food-farm",
                "food",
                "truck"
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
            "id": "food_food_truck_guide-food-truck-3",
            "name": "food-truck primary",
            "category": "food-truck",
            "tags": [
                "food-farm",
                "food",
                "truck"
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
            "id": "food_food_truck_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "food-farm",
                "food",
                "truck"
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
            "id": "food_food_truck_guide-food-5",
            "name": "food backup",
            "category": "food",
            "tags": [
                "food-farm",
                "food",
                "truck"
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
            "id": "food_food_truck_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "food-farm",
                "food",
                "truck"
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
            "id": "food_food_truck_guide-food-truck-7",
            "name": "food-truck backup",
            "category": "food-truck",
            "tags": [
                "food-farm",
                "food",
                "truck"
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
            "id": "food_food_truck_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "food-farm",
                "food",
                "truck"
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
