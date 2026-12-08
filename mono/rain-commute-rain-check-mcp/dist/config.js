export const config = {
    "name": "rain-commute-rain-check-mcp",
    "title": "Commute Rain Audit",
    "description": "Audit rain shells, waterproof shoes, dry bags and covered commute routes. Real local JSON analysis, 25 MCP tools, no paywall.",
    "prefix": "commute_rain",
    "entity": "rain commute item",
    "categories": [
        {
            "id": "coat",
            "label": "Coat",
            "baseline": 2
        },
        {
            "id": "shoes",
            "label": "Shoes",
            "baseline": 1
        },
        {
            "id": "bag",
            "label": "Bag",
            "baseline": 1
        },
        {
            "id": "route",
            "label": "Route",
            "baseline": 1
        }
    ],
    "metric": {
        "id": "rain_readiness",
        "label": "Rain readiness",
        "unit": "score",
        "target": 3,
        "direction": "higher"
    },
    "target": {
        "maxItems": 20,
        "budget": 300,
        "coverage": 0.75,
        "expiryDays": 0
    },
    "dependencies": [
        {
            "id": "coat",
            "label": "Coat",
            "categories": [
                "coat"
            ]
        },
        {
            "id": "shoes",
            "label": "Shoes",
            "categories": [
                "shoes"
            ]
        },
        {
            "id": "bag",
            "label": "Bag",
            "categories": [
                "bag"
            ]
        },
        {
            "id": "route",
            "label": "Route",
            "categories": [
                "route"
            ]
        }
    ],
    "sample": [
        {
            "id": "commute_rain-rain-shell",
            "name": "Rain shell",
            "category": "coat",
            "tags": [
                "coat"
            ],
            "cost": 80,
            "quantity": 1,
            "condition": "good"
        },
        {
            "id": "commute_rain-waterproof-shoes",
            "name": "Waterproof shoes",
            "category": "shoes",
            "tags": [
                "shoes"
            ],
            "cost": 100,
            "quantity": 1,
            "condition": "good"
        },
        {
            "id": "commute_rain-dry-bag",
            "name": "Dry bag",
            "category": "bag",
            "tags": [
                "bag"
            ],
            "cost": 30,
            "quantity": 1,
            "condition": "new"
        },
        {
            "id": "commute_rain-covered-route",
            "name": "Covered route",
            "category": "route",
            "tags": [
                "route"
            ],
            "cost": 0,
            "quantity": 1,
            "condition": "good"
        }
    ]
};
