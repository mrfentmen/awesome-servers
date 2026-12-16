export const config = {
    "name": "cast-iron-restore-guide-mcp",
    "title": "Cast Iron Restore Matcher",
    "description": "Real local JSON analysis of cast iron restore in the Cast Iron lane. 25 MCP tools, no paywall.",
    "prefix": "cast_iron_cast_iron_restore_guide",
    "entity": "cast iron restore item",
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
            "id": "cast_iron_cast_iron_restore_guide-coverage-1",
            "name": "Coverage primary",
            "category": "coverage",
            "tags": [
                "cast-iron",
                "cast",
                "iron"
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
            "id": "cast_iron_cast_iron_restore_guide-gaps-2",
            "name": "Gaps primary",
            "category": "gaps",
            "tags": [
                "cast-iron",
                "cast",
                "iron"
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
            "id": "cast_iron_cast_iron_restore_guide-costs-3",
            "name": "Costs primary",
            "category": "costs",
            "tags": [
                "cast-iron",
                "cast",
                "iron"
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
            "id": "cast_iron_cast_iron_restore_guide-deadlines-4",
            "name": "Deadlines primary",
            "category": "deadlines",
            "tags": [
                "cast-iron",
                "cast",
                "iron"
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
            "id": "cast_iron_cast_iron_restore_guide-coverage-5",
            "name": "Coverage backup",
            "category": "coverage",
            "tags": [
                "cast-iron",
                "cast",
                "iron"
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
            "id": "cast_iron_cast_iron_restore_guide-gaps-6",
            "name": "Gaps backup",
            "category": "gaps",
            "tags": [
                "cast-iron",
                "cast",
                "iron"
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
            "id": "cast_iron_cast_iron_restore_guide-costs-7",
            "name": "Costs backup",
            "category": "costs",
            "tags": [
                "cast-iron",
                "cast",
                "iron"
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
            "id": "cast_iron_cast_iron_restore_guide-deadlines-8",
            "name": "Deadlines backup",
            "category": "deadlines",
            "tags": [
                "cast-iron",
                "cast",
                "iron"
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
