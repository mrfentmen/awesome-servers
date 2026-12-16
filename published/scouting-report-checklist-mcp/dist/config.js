export const config = {
    "name": "scouting-report-checklist-mcp",
    "title": "scouting report checklist Checklist",
    "description": "Real local JSON analysis of scouting report checklist in the Sports Coaching lane. 25 MCP tools, no paywall.",
    "prefix": "coach_scouting_report_checklist",
    "entity": "scouting report checklist item",
    "categories": [
        {
            "id": "coach",
            "label": "coach",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "scouting-report",
            "label": "scouting-report",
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
            "id": "coach_scouting_report_checklist-coach-1",
            "name": "coach primary",
            "category": "coach",
            "tags": [
                "sports-coaching",
                "scouting",
                "report"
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
            "id": "coach_scouting_report_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "sports-coaching",
                "scouting",
                "report"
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
            "id": "coach_scouting_report_checklist-scouting-report-3",
            "name": "scouting-report primary",
            "category": "scouting-report",
            "tags": [
                "sports-coaching",
                "scouting",
                "report"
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
            "id": "coach_scouting_report_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "sports-coaching",
                "scouting",
                "report"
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
            "id": "coach_scouting_report_checklist-coach-5",
            "name": "coach backup",
            "category": "coach",
            "tags": [
                "sports-coaching",
                "scouting",
                "report"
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
            "id": "coach_scouting_report_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "sports-coaching",
                "scouting",
                "report"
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
            "id": "coach_scouting_report_checklist-scouting-report-7",
            "name": "scouting-report backup",
            "category": "scouting-report",
            "tags": [
                "sports-coaching",
                "scouting",
                "report"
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
            "id": "coach_scouting_report_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "sports-coaching",
                "scouting",
                "report"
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
