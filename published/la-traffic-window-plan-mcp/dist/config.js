export const config = {
    "name": "la-traffic-window-plan-mcp",
    "title": "Traffic Window Planning Audit",
    "description": "Plan traffic window by category, cost, coverage and dependency gaps. Real local JSON analysis, 25 MCP tools, no paywall.",
    "prefix": "traffic_window_plan",
    "entity": "traffic window plan",
    "categories": [
        {
            "id": "departure",
            "label": "Departure",
            "baseline": 2
        },
        {
            "id": "freeway",
            "label": "Freeway",
            "baseline": 1
        },
        {
            "id": "incidents",
            "label": "Incidents",
            "baseline": 1
        },
        {
            "id": "alternate",
            "label": "Alternate",
            "baseline": 1
        }
    ],
    "metric": {
        "id": "travel_minutes",
        "label": "Travel minutes",
        "unit": "min",
        "target": 45,
        "direction": "lower"
    },
    "target": {
        "maxItems": 20,
        "budget": 150,
        "coverage": 0.75,
        "expiryDays": 0
    },
    "dependencies": [
        {
            "id": "departure",
            "label": "Departure",
            "categories": [
                "departure"
            ]
        },
        {
            "id": "freeway",
            "label": "Freeway",
            "categories": [
                "freeway"
            ]
        },
        {
            "id": "incidents",
            "label": "Incidents",
            "categories": [
                "incidents"
            ]
        },
        {
            "id": "alternate",
            "label": "Alternate",
            "categories": [
                "alternate"
            ]
        }
    ],
    "sample": [
        {
            "id": "traffic_window_plan-morning-departure",
            "name": "Morning departure",
            "category": "departure",
            "tags": [
                "departure"
            ],
            "cost": 0,
            "quantity": 35,
            "condition": "good"
        },
        {
            "id": "traffic_window_plan-freeway-segment",
            "name": "Freeway segment",
            "category": "freeway",
            "tags": [
                "freeway"
            ],
            "cost": 0,
            "quantity": 50,
            "condition": "fair"
        },
        {
            "id": "traffic_window_plan-incident-check",
            "name": "Incident check",
            "category": "incidents",
            "tags": [
                "incidents"
            ],
            "cost": 0,
            "quantity": 10,
            "condition": "good"
        },
        {
            "id": "traffic_window_plan-alternate-route",
            "name": "Alternate route",
            "category": "alternate",
            "tags": [
                "alternate"
            ],
            "cost": 0,
            "quantity": 40,
            "condition": "good"
        }
    ]
};
