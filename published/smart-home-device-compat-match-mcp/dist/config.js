export const config = {
    "name": "smart-home-device-compat-match-mcp",
    "title": "Smart Home Compatibility Match Audit",
    "description": "Match smart home compatibility by category, cost, coverage and dependency gaps. Real local JSON analysis, 25 MCP tools, no paywall.",
    "prefix": "device_compat_match",
    "entity": "smart-home device match",
    "categories": [
        {
            "id": "hub",
            "label": "Hubs",
            "baseline": 1
        },
        {
            "id": "light",
            "label": "Lights",
            "baseline": 3
        },
        {
            "id": "sensor",
            "label": "Sensors",
            "baseline": 3
        },
        {
            "id": "plug",
            "label": "Plugs",
            "baseline": 2
        }
    ],
    "metric": {
        "id": "active_overlap",
        "label": "Protocol overlap",
        "unit": "duplicate tags",
        "target": 0,
        "direction": "lower"
    },
    "target": {
        "maxItems": 20,
        "budget": 500,
        "coverage": 0.75,
        "expiryDays": 0
    },
    "dependencies": [
        {
            "id": "hub",
            "label": "Hub",
            "categories": [
                "hub"
            ]
        },
        {
            "id": "light",
            "label": "Lighting",
            "categories": [
                "light"
            ]
        },
        {
            "id": "sensor",
            "label": "Sensors",
            "categories": [
                "sensor"
            ]
        },
        {
            "id": "plug",
            "label": "Plugs",
            "categories": [
                "plug"
            ]
        }
    ],
    "sample": [
        {
            "id": "smart-hub",
            "name": "Matter hub",
            "category": "hub",
            "tags": [
                "wifi",
                "matter"
            ],
            "cost": 90,
            "quantity": 1,
            "condition": "new"
        },
        {
            "id": "smart-light",
            "name": "Wi-Fi bulb",
            "category": "light",
            "tags": [
                "wifi"
            ],
            "cost": 20,
            "quantity": 3,
            "condition": "good"
        },
        {
            "id": "smart-sensor",
            "name": "Zigbee sensor",
            "category": "sensor",
            "tags": [
                "zigbee"
            ],
            "cost": 15,
            "quantity": 4,
            "condition": "good"
        },
        {
            "id": "smart-plug",
            "name": "Matter plug",
            "category": "plug",
            "tags": [
                "matter"
            ],
            "cost": 25,
            "quantity": 2,
            "condition": "new"
        }
    ]
};
