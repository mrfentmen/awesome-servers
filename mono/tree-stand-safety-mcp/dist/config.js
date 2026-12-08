export const config = {
    "name": "tree-stand-safety-mcp",
    "title": "Tree Stand Safety Tracker",
    "description": "Real local JSON analysis of tree stand safety in the Tree Stand lane. 25 MCP tools, no paywall.",
    "prefix": "tree_stand_tree_stand_safety",
    "entity": "tree stand safety item",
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
            "id": "tree_stand_tree_stand_safety-coverage-1",
            "name": "Coverage primary",
            "category": "coverage",
            "tags": [
                "tree-stand",
                "tree",
                "stand"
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
            "id": "tree_stand_tree_stand_safety-gaps-2",
            "name": "Gaps primary",
            "category": "gaps",
            "tags": [
                "tree-stand",
                "tree",
                "stand"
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
            "id": "tree_stand_tree_stand_safety-costs-3",
            "name": "Costs primary",
            "category": "costs",
            "tags": [
                "tree-stand",
                "tree",
                "stand"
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
            "id": "tree_stand_tree_stand_safety-deadlines-4",
            "name": "Deadlines primary",
            "category": "deadlines",
            "tags": [
                "tree-stand",
                "tree",
                "stand"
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
            "id": "tree_stand_tree_stand_safety-coverage-5",
            "name": "Coverage backup",
            "category": "coverage",
            "tags": [
                "tree-stand",
                "tree",
                "stand"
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
            "id": "tree_stand_tree_stand_safety-gaps-6",
            "name": "Gaps backup",
            "category": "gaps",
            "tags": [
                "tree-stand",
                "tree",
                "stand"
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
            "id": "tree_stand_tree_stand_safety-costs-7",
            "name": "Costs backup",
            "category": "costs",
            "tags": [
                "tree-stand",
                "tree",
                "stand"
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
            "id": "tree_stand_tree_stand_safety-deadlines-8",
            "name": "Deadlines backup",
            "category": "deadlines",
            "tags": [
                "tree-stand",
                "tree",
                "stand"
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
