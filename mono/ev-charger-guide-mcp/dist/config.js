export const config = {
    "name": "ev-charger-guide-mcp",
    "title": "ev charger guide Guide",
    "description": "Real local JSON analysis of ev charger guide in the Energy & Planet lane. 25 MCP tools, no paywall.",
    "prefix": "planet_ev_charger_guide",
    "entity": "ev charger guide item",
    "categories": [
        {
            "id": "planet",
            "label": "planet",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "ev-charger",
            "label": "ev-charger",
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
                "planet"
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
            "id": "planet_ev_charger_guide-planet-1",
            "name": "planet primary",
            "category": "planet",
            "tags": [
                "energy-planet",
                "ev",
                "charger"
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
            "id": "planet_ev_charger_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "energy-planet",
                "ev",
                "charger"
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
            "id": "planet_ev_charger_guide-ev-charger-3",
            "name": "ev-charger primary",
            "category": "ev-charger",
            "tags": [
                "energy-planet",
                "ev",
                "charger"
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
            "id": "planet_ev_charger_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "energy-planet",
                "ev",
                "charger"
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
            "id": "planet_ev_charger_guide-planet-5",
            "name": "planet backup",
            "category": "planet",
            "tags": [
                "energy-planet",
                "ev",
                "charger"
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
            "id": "planet_ev_charger_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "energy-planet",
                "ev",
                "charger"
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
            "id": "planet_ev_charger_guide-ev-charger-7",
            "name": "ev-charger backup",
            "category": "ev-charger",
            "tags": [
                "energy-planet",
                "ev",
                "charger"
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
            "id": "planet_ev_charger_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "energy-planet",
                "ev",
                "charger"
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
