export const config = {
    "name": "lesson-plan-tracker-mcp",
    "title": "lesson plan tracker Tracker",
    "description": "Real local JSON analysis of lesson plan tracker in the K-12 Schools lane. 25 MCP tools, no paywall.",
    "prefix": "k12_lesson_plan_tracker",
    "entity": "lesson plan tracker item",
    "categories": [
        {
            "id": "k12",
            "label": "k12",
            "baseline": 2
        },
        {
            "id": "tracker",
            "label": "tracker",
            "baseline": 2
        },
        {
            "id": "lesson-plan",
            "label": "lesson-plan",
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
                "k12"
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
            "id": "k12_lesson_plan_tracker-k12-1",
            "name": "k12 primary",
            "category": "k12",
            "tags": [
                "k-12-schools",
                "lesson",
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
            "id": "k12_lesson_plan_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "k-12-schools",
                "lesson",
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
            "id": "k12_lesson_plan_tracker-lesson-plan-3",
            "name": "lesson-plan primary",
            "category": "lesson-plan",
            "tags": [
                "k-12-schools",
                "lesson",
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
            "id": "k12_lesson_plan_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "k-12-schools",
                "lesson",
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
            "id": "k12_lesson_plan_tracker-k12-5",
            "name": "k12 backup",
            "category": "k12",
            "tags": [
                "k-12-schools",
                "lesson",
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
            "id": "k12_lesson_plan_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "k-12-schools",
                "lesson",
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
            "id": "k12_lesson_plan_tracker-lesson-plan-7",
            "name": "lesson-plan backup",
            "category": "lesson-plan",
            "tags": [
                "k-12-schools",
                "lesson",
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
            "id": "k12_lesson_plan_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "k-12-schools",
                "lesson",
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
