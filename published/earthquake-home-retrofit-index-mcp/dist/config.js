export const config = {
    "name": "earthquake-home-retrofit-index-mcp",
    "title": "Home Retrofit Archive",
    "description": "Archive home retrofit by category, cost, coverage and dependency gaps. Real local JSON analysis, 25 MCP tools, no paywall.",
    "prefix": "home_retrofit_index",
    "entity": "retrofit item archive",
    "categories": [
        {
            "id": "foundation",
            "label": "Foundation",
            "baseline": 2
        },
        {
            "id": "frame",
            "label": "Frame",
            "baseline": 1
        },
        {
            "id": "water-heater",
            "label": "Water Heater",
            "baseline": 1
        },
        {
            "id": "contents",
            "label": "Contents",
            "baseline": 1
        }
    ],
    "metric": {
        "id": "retrofit_points",
        "label": "Retrofit points",
        "unit": "points",
        "target": 4,
        "direction": "higher"
    },
    "target": {
        "maxItems": 20,
        "budget": 4700,
        "coverage": 0.75,
        "expiryDays": 0
    },
    "dependencies": [
        {
            "id": "foundation",
            "label": "Foundation",
            "categories": [
                "foundation"
            ]
        },
        {
            "id": "frame",
            "label": "Frame",
            "categories": [
                "frame"
            ]
        },
        {
            "id": "water-heater",
            "label": "Water Heater",
            "categories": [
                "water-heater"
            ]
        },
        {
            "id": "contents",
            "label": "Contents",
            "categories": [
                "contents"
            ]
        }
    ],
    "sample": [
        {
            "id": "home_retrofit_index-foundation-bolts",
            "name": "Foundation bolts",
            "category": "foundation",
            "tags": [
                "foundation"
            ],
            "cost": 1200,
            "quantity": 4,
            "condition": "good"
        },
        {
            "id": "home_retrofit_index-cripple-wall-bracing",
            "name": "Cripple wall bracing",
            "category": "frame",
            "tags": [
                "frame"
            ],
            "cost": 2500,
            "quantity": 2,
            "condition": "fair"
        },
        {
            "id": "home_retrofit_index-water-heater-strap",
            "name": "Water heater strap",
            "category": "water-heater",
            "tags": [
                "water-heater"
            ],
            "cost": 150,
            "quantity": 1,
            "condition": "new"
        },
        {
            "id": "home_retrofit_index-cabinet-latches",
            "name": "Cabinet latches",
            "category": "contents",
            "tags": [
                "contents"
            ],
            "cost": 60,
            "quantity": 3,
            "condition": "good"
        }
    ]
};
