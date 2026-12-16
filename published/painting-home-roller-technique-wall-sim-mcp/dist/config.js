export const config = {
    "name": "painting-home-roller-technique-wall-sim-mcp",
    "title": "Roller Technique Wall Simulator",
    "description": "Real local JSON analysis of roller technique wall in the Home Painting lane. 25 MCP tools, no paywall.",
    "prefix": "painting_home_painting_home_roller_technique_wall_sim",
    "entity": "roller technique wall item",
    "categories": [
        {
            "id": "inputs",
            "label": "Inputs",
            "baseline": 2
        },
        {
            "id": "scenarios",
            "label": "Scenarios",
            "baseline": 2
        },
        {
            "id": "outputs",
            "label": "Outputs",
            "baseline": 2
        },
        {
            "id": "assumptions",
            "label": "Assumptions",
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
                "inputs"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "assumptions"
            ]
        }
    ],
    "sample": [
        {
            "id": "painting_home_painting_home_roller_technique_wall_sim-inputs-1",
            "name": "Inputs primary",
            "category": "inputs",
            "tags": [
                "home-painting",
                "painting",
                "home"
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
            "id": "painting_home_painting_home_roller_technique_wall_sim-scenarios-2",
            "name": "Scenarios primary",
            "category": "scenarios",
            "tags": [
                "home-painting",
                "painting",
                "home"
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
            "id": "painting_home_painting_home_roller_technique_wall_sim-outputs-3",
            "name": "Outputs primary",
            "category": "outputs",
            "tags": [
                "home-painting",
                "painting",
                "home"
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
            "id": "painting_home_painting_home_roller_technique_wall_sim-assumptions-4",
            "name": "Assumptions primary",
            "category": "assumptions",
            "tags": [
                "home-painting",
                "painting",
                "home"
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
            "id": "painting_home_painting_home_roller_technique_wall_sim-inputs-5",
            "name": "Inputs backup",
            "category": "inputs",
            "tags": [
                "home-painting",
                "painting",
                "home"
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
            "id": "painting_home_painting_home_roller_technique_wall_sim-scenarios-6",
            "name": "Scenarios backup",
            "category": "scenarios",
            "tags": [
                "home-painting",
                "painting",
                "home"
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
            "id": "painting_home_painting_home_roller_technique_wall_sim-outputs-7",
            "name": "Outputs backup",
            "category": "outputs",
            "tags": [
                "home-painting",
                "painting",
                "home"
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
            "id": "painting_home_painting_home_roller_technique_wall_sim-assumptions-8",
            "name": "Assumptions backup",
            "category": "assumptions",
            "tags": [
                "home-painting",
                "painting",
                "home"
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
