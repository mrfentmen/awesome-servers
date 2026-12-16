export const config = {
    "name": "irobot-schedule-mcp",
    "title": "Irobot Schedule Tracker",
    "description": "Real local JSON analysis of irobot schedule in the Irobot Schedule lane. 25 MCP tools, no paywall.",
    "prefix": "irobot_schedule_irobot_schedule",
    "entity": "irobot schedule item",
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
            "id": "irobot_schedule_irobot_schedule-coverage-1",
            "name": "Coverage primary",
            "category": "coverage",
            "tags": [
                "irobot-schedule",
                "irobot",
                "schedule"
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
            "id": "irobot_schedule_irobot_schedule-gaps-2",
            "name": "Gaps primary",
            "category": "gaps",
            "tags": [
                "irobot-schedule",
                "irobot",
                "schedule"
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
            "id": "irobot_schedule_irobot_schedule-costs-3",
            "name": "Costs primary",
            "category": "costs",
            "tags": [
                "irobot-schedule",
                "irobot",
                "schedule"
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
            "id": "irobot_schedule_irobot_schedule-deadlines-4",
            "name": "Deadlines primary",
            "category": "deadlines",
            "tags": [
                "irobot-schedule",
                "irobot",
                "schedule"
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
            "id": "irobot_schedule_irobot_schedule-coverage-5",
            "name": "Coverage backup",
            "category": "coverage",
            "tags": [
                "irobot-schedule",
                "irobot",
                "schedule"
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
            "id": "irobot_schedule_irobot_schedule-gaps-6",
            "name": "Gaps backup",
            "category": "gaps",
            "tags": [
                "irobot-schedule",
                "irobot",
                "schedule"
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
            "id": "irobot_schedule_irobot_schedule-costs-7",
            "name": "Costs backup",
            "category": "costs",
            "tags": [
                "irobot-schedule",
                "irobot",
                "schedule"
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
            "id": "irobot_schedule_irobot_schedule-deadlines-8",
            "name": "Deadlines backup",
            "category": "deadlines",
            "tags": [
                "irobot-schedule",
                "irobot",
                "schedule"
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
