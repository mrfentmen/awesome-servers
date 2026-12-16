export const config = {
    "name": "pressure-cooker-timing-guide-mcp",
    "title": "Instant Pot Cheat Tracker",
    "description": "Real local JSON analysis of instant pot cheat in the Instant Pot lane. 25 MCP tools, no paywall.",
    "prefix": "instant_pot_instant_pot_cheat_sheet",
    "entity": "instant pot cheat item",
    "categories": [
        {
            "id": "coverage",
            "label": "Coverage",
            "baseline": 2
        },
        {
            "id": "gaps",
            "label": "Gaps",
            "baseline": 2
        },
        {
            "id": "costs",
            "label": "Costs",
            "baseline": 2
        },
        {
            "id": "deadlines",
            "label": "Deadlines",
            "baseline": 2
        }
    ],
    "metric": {
        "id": "service_gap",
        "label": "Days since activity",
        "unit": "days",
        "target": 7,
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
                "coverage"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "deadlines"
            ]
        }
    ],
    "sample": [
        {
            "id": "instant_pot_instant_pot_cheat_sheet-coverage-1",
            "name": "Coverage primary",
            "category": "coverage",
            "tags": [
                "instant-pot",
                "instant",
                "pot"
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
            "id": "instant_pot_instant_pot_cheat_sheet-gaps-2",
            "name": "Gaps primary",
            "category": "gaps",
            "tags": [
                "instant-pot",
                "instant",
                "pot"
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
            "id": "instant_pot_instant_pot_cheat_sheet-costs-3",
            "name": "Costs primary",
            "category": "costs",
            "tags": [
                "instant-pot",
                "instant",
                "pot"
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
            "id": "instant_pot_instant_pot_cheat_sheet-deadlines-4",
            "name": "Deadlines primary",
            "category": "deadlines",
            "tags": [
                "instant-pot",
                "instant",
                "pot"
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
            "id": "instant_pot_instant_pot_cheat_sheet-coverage-5",
            "name": "Coverage backup",
            "category": "coverage",
            "tags": [
                "instant-pot",
                "instant",
                "pot"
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
            "id": "instant_pot_instant_pot_cheat_sheet-gaps-6",
            "name": "Gaps backup",
            "category": "gaps",
            "tags": [
                "instant-pot",
                "instant",
                "pot"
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
            "id": "instant_pot_instant_pot_cheat_sheet-costs-7",
            "name": "Costs backup",
            "category": "costs",
            "tags": [
                "instant-pot",
                "instant",
                "pot"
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
            "id": "instant_pot_instant_pot_cheat_sheet-deadlines-8",
            "name": "Deadlines backup",
            "category": "deadlines",
            "tags": [
                "instant-pot",
                "instant",
                "pot"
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
