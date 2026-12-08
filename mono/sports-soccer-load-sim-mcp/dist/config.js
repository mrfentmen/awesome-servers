export const config = {
    "name": "sports-soccer-load-sim-mcp",
    "title": "Soccer Load Simulator",
    "description": "Simulate soccer load by category, cost, coverage and dependency gaps. Real local JSON analysis, 25 MCP tools, no paywall.",
    "prefix": "soccer_load_sim",
    "entity": "session simulation",
    "categories": [
        {
            "id": "training",
            "label": "Training",
            "baseline": 3
        },
        {
            "id": "match",
            "label": "Matches",
            "baseline": 2
        },
        {
            "id": "recovery",
            "label": "Recovery",
            "baseline": 2
        },
        {
            "id": "gym",
            "label": "Gym",
            "baseline": 2
        }
    ],
    "metric": {
        "id": "service_gap",
        "label": "Session minutes",
        "unit": "minutes",
        "target": 90,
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
            "id": "training",
            "label": "Training load",
            "categories": [
                "training"
            ]
        },
        {
            "id": "match",
            "label": "Match load",
            "categories": [
                "match"
            ]
        },
        {
            "id": "recovery",
            "label": "Recovery",
            "categories": [
                "recovery"
            ]
        },
        {
            "id": "gym",
            "label": "Strength",
            "categories": [
                "gym"
            ]
        }
    ],
    "sample": [
        {
            "id": "soccer-training",
            "name": "Team training",
            "category": "training",
            "tags": [
                "ball"
            ],
            "cost": 0,
            "quantity": 75,
            "condition": "good"
        },
        {
            "id": "soccer-match",
            "name": "League match",
            "category": "match",
            "tags": [
                "match"
            ],
            "cost": 20,
            "quantity": 90,
            "condition": "good"
        },
        {
            "id": "soccer-recovery",
            "name": "Recovery session",
            "category": "recovery",
            "tags": [
                "mobility"
            ],
            "cost": 0,
            "quantity": 30,
            "condition": "good"
        },
        {
            "id": "soccer-gym",
            "name": "Strength session",
            "category": "gym",
            "tags": [
                "lower-body"
            ],
            "cost": 15,
            "quantity": 60,
            "condition": "fair"
        }
    ]
};
