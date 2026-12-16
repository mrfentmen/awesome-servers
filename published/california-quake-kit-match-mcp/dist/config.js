export const config = {
    "name": "california-quake-kit-match-mcp",
    "title": "Earthquake Kit Match Audit",
    "description": "Match earthquake kit by category, cost, coverage and dependency gaps. Real local JSON analysis, 25 MCP tools, no paywall.",
    "prefix": "quake_kit_match",
    "entity": "kit item match",
    "categories": [
        {
            "id": "water",
            "label": "Water",
            "baseline": 2
        },
        {
            "id": "food",
            "label": "Food",
            "baseline": 1
        },
        {
            "id": "tools",
            "label": "Tools",
            "baseline": 1
        },
        {
            "id": "docs",
            "label": "Docs",
            "baseline": 1
        }
    ],
    "metric": {
        "id": "kit_days",
        "label": "Kit days",
        "unit": "days",
        "target": 7,
        "direction": "higher"
    },
    "target": {
        "maxItems": 20,
        "budget": 250,
        "coverage": 0.75,
        "expiryDays": 0
    },
    "dependencies": [
        {
            "id": "water",
            "label": "Water",
            "categories": [
                "water"
            ]
        },
        {
            "id": "food",
            "label": "Food",
            "categories": [
                "food"
            ]
        },
        {
            "id": "tools",
            "label": "Tools",
            "categories": [
                "tools"
            ]
        },
        {
            "id": "docs",
            "label": "Docs",
            "categories": [
                "docs"
            ]
        }
    ],
    "sample": [
        {
            "id": "quake_kit_match-drinking-water",
            "name": "Drinking water",
            "category": "water",
            "tags": [
                "water"
            ],
            "cost": 30,
            "quantity": 7,
            "condition": "new"
        },
        {
            "id": "quake_kit_match-emergency-food",
            "name": "Emergency food",
            "category": "food",
            "tags": [
                "food"
            ],
            "cost": 60,
            "quantity": 7,
            "condition": "new"
        },
        {
            "id": "quake_kit_match-multi-tool",
            "name": "Multi-tool",
            "category": "tools",
            "tags": [
                "tools"
            ],
            "cost": 80,
            "quantity": 1,
            "condition": "good"
        },
        {
            "id": "quake_kit_match-document-copies",
            "name": "Document copies",
            "category": "docs",
            "tags": [
                "docs"
            ],
            "cost": 0,
            "quantity": 1,
            "condition": "good"
        }
    ]
};
