export const config = {
    "name": "snow-winter-travel-match-mcp",
    "title": "Winter Travel Match Audit",
    "description": "Match winter travel by category, cost, coverage and dependency gaps. Real local JSON analysis, 25 MCP tools, no paywall.",
    "prefix": "winter_travel_match",
    "entity": "winter travel item match",
    "categories": [
        {
            "id": "vehicle",
            "label": "Vehicle",
            "baseline": 2
        },
        {
            "id": "emergency",
            "label": "Emergency",
            "baseline": 1
        },
        {
            "id": "route",
            "label": "Route",
            "baseline": 1
        },
        {
            "id": "clothing",
            "label": "Clothing",
            "baseline": 1
        }
    ],
    "metric": {
        "id": "tread_depth",
        "label": "Tire tread",
        "unit": "mm",
        "target": 4,
        "direction": "higher"
    },
    "target": {
        "maxItems": 20,
        "budget": 1000,
        "coverage": 0.75,
        "expiryDays": 0
    },
    "dependencies": [
        {
            "id": "vehicle",
            "label": "Vehicle",
            "categories": [
                "vehicle"
            ]
        },
        {
            "id": "emergency",
            "label": "Emergency",
            "categories": [
                "emergency"
            ]
        },
        {
            "id": "route",
            "label": "Route",
            "categories": [
                "route"
            ]
        },
        {
            "id": "clothing",
            "label": "Clothing",
            "categories": [
                "clothing"
            ]
        }
    ],
    "sample": [
        {
            "id": "winter_travel_match-winter-tires",
            "name": "Winter tires",
            "category": "vehicle",
            "tags": [
                "vehicle"
            ],
            "cost": 600,
            "quantity": 6,
            "condition": "good"
        },
        {
            "id": "winter_travel_match-emergency-kit",
            "name": "Emergency kit",
            "category": "emergency",
            "tags": [
                "emergency"
            ],
            "cost": 80,
            "quantity": 1,
            "condition": "new"
        },
        {
            "id": "winter_travel_match-mountain-pass",
            "name": "Mountain pass",
            "category": "route",
            "tags": [
                "route"
            ],
            "cost": 0,
            "quantity": 1,
            "condition": "fair"
        },
        {
            "id": "winter_travel_match-insulated-coat",
            "name": "Insulated coat",
            "category": "clothing",
            "tags": [
                "clothing"
            ],
            "cost": 150,
            "quantity": 1,
            "condition": "good"
        }
    ]
};
