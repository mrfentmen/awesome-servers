export const config = {
    "name": "chestnut-roast-guide-mcp",
    "title": "Chestnut Roast Guide Matcher",
    "description": "Real local JSON analysis of chestnut roast guide in the Chestnut Roast lane. 25 MCP tools, no paywall.",
    "prefix": "chestnut_roast_chestnut_roast_guide",
    "entity": "chestnut roast guide item",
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
        "id": "clearance_risk",
        "label": "Claim risk",
        "unit": "score",
        "target": 0,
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
            "id": "chestnut_roast_chestnut_roast_guide-coverage-1",
            "name": "Coverage primary",
            "category": "coverage",
            "tags": [
                "chestnut-roast",
                "chestnut",
                "roast"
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
            "id": "chestnut_roast_chestnut_roast_guide-gaps-2",
            "name": "Gaps primary",
            "category": "gaps",
            "tags": [
                "chestnut-roast",
                "chestnut",
                "roast"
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
            "id": "chestnut_roast_chestnut_roast_guide-costs-3",
            "name": "Costs primary",
            "category": "costs",
            "tags": [
                "chestnut-roast",
                "chestnut",
                "roast"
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
            "id": "chestnut_roast_chestnut_roast_guide-deadlines-4",
            "name": "Deadlines primary",
            "category": "deadlines",
            "tags": [
                "chestnut-roast",
                "chestnut",
                "roast"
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
            "id": "chestnut_roast_chestnut_roast_guide-coverage-5",
            "name": "Coverage backup",
            "category": "coverage",
            "tags": [
                "chestnut-roast",
                "chestnut",
                "roast"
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
            "id": "chestnut_roast_chestnut_roast_guide-gaps-6",
            "name": "Gaps backup",
            "category": "gaps",
            "tags": [
                "chestnut-roast",
                "chestnut",
                "roast"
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
            "id": "chestnut_roast_chestnut_roast_guide-costs-7",
            "name": "Costs backup",
            "category": "costs",
            "tags": [
                "chestnut-roast",
                "chestnut",
                "roast"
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
            "id": "chestnut_roast_chestnut_roast_guide-deadlines-8",
            "name": "Deadlines backup",
            "category": "deadlines",
            "tags": [
                "chestnut-roast",
                "chestnut",
                "roast"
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
