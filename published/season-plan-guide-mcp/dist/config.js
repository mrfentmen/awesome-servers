export const config = {
    "name": "season-plan-guide-mcp",
    "title": "season plan guide Guide",
    "description": "Real local JSON analysis of season plan guide in the Sports Coaching lane. 25 MCP tools, no paywall.",
    "prefix": "coach_season_plan_guide",
    "entity": "season plan guide item",
    "categories": [
        {
            "id": "coach",
            "label": "coach",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "season-plan",
            "label": "season-plan",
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
                "coach"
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
            "id": "coach_season_plan_guide-coach-1",
            "name": "coach primary",
            "category": "coach",
            "tags": [
                "sports-coaching",
                "season",
                "plan"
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
            "id": "coach_season_plan_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "sports-coaching",
                "season",
                "plan"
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
            "id": "coach_season_plan_guide-season-plan-3",
            "name": "season-plan primary",
            "category": "season-plan",
            "tags": [
                "sports-coaching",
                "season",
                "plan"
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
            "id": "coach_season_plan_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "sports-coaching",
                "season",
                "plan"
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
            "id": "coach_season_plan_guide-coach-5",
            "name": "coach backup",
            "category": "coach",
            "tags": [
                "sports-coaching",
                "season",
                "plan"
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
            "id": "coach_season_plan_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "sports-coaching",
                "season",
                "plan"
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
            "id": "coach_season_plan_guide-season-plan-7",
            "name": "season-plan backup",
            "category": "season-plan",
            "tags": [
                "sports-coaching",
                "season",
                "plan"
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
            "id": "coach_season_plan_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "sports-coaching",
                "season",
                "plan"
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
