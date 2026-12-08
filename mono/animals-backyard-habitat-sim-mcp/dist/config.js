export const config = {
    "name": "animals-backyard-habitat-sim-mcp",
    "title": "Backyard Habitat Simulator",
    "description": "Simulate backyard habitat by category, cost, coverage and dependency gaps. Real local JSON analysis, 25 MCP tools, no paywall.",
    "prefix": "backyard_habitat_sim",
    "entity": "habitat feature simulation",
    "categories": [
        {
            "id": "plants",
            "label": "Plants",
            "baseline": 2
        },
        {
            "id": "water",
            "label": "Water",
            "baseline": 1
        },
        {
            "id": "shelter",
            "label": "Shelter",
            "baseline": 1
        },
        {
            "id": "pesticide",
            "label": "Pesticide",
            "baseline": 1
        }
    ],
    "metric": {
        "id": "native_species",
        "label": "Native species",
        "unit": "species",
        "target": 5,
        "direction": "higher"
    },
    "target": {
        "maxItems": 20,
        "budget": 150,
        "coverage": 0.75,
        "expiryDays": 0
    },
    "dependencies": [
        {
            "id": "plants",
            "label": "Plants",
            "categories": [
                "plants"
            ]
        },
        {
            "id": "water",
            "label": "Water",
            "categories": [
                "water"
            ]
        },
        {
            "id": "shelter",
            "label": "Shelter",
            "categories": [
                "shelter"
            ]
        },
        {
            "id": "pesticide",
            "label": "Pesticide",
            "categories": [
                "pesticide"
            ]
        }
    ],
    "sample": [
        {
            "id": "backyard_habitat_sim-native-plants",
            "name": "Native plants",
            "category": "plants",
            "tags": [
                "plants"
            ],
            "cost": 80,
            "quantity": 6,
            "condition": "good"
        },
        {
            "id": "backyard_habitat_sim-water-source",
            "name": "Water source",
            "category": "water",
            "tags": [
                "water"
            ],
            "cost": 40,
            "quantity": 1,
            "condition": "good"
        },
        {
            "id": "backyard_habitat_sim-brush-shelter",
            "name": "Brush shelter",
            "category": "shelter",
            "tags": [
                "shelter"
            ],
            "cost": 0,
            "quantity": 2,
            "condition": "good"
        },
        {
            "id": "backyard_habitat_sim-pesticide-free-zone",
            "name": "Pesticide-free zone",
            "category": "pesticide",
            "tags": [
                "pesticide"
            ],
            "cost": 0,
            "quantity": 1,
            "condition": "good"
        }
    ]
};
