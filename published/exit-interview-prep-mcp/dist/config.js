export const config = {
    "name": "exit-interview-prep-mcp",
    "title": "Exit Interview Prep Checklist",
    "description": "Real local JSON analysis of exit interview prep in the Career Ladder lane. 25 MCP tools, no paywall.",
    "prefix": "career_ladder_exit_interview_prep",
    "entity": "exit interview prep item",
    "categories": [
        {
            "id": "rows",
            "label": "Rows",
            "baseline": 2
        },
        {
            "id": "flags",
            "label": "Flags",
            "baseline": 2
        },
        {
            "id": "totals",
            "label": "Totals",
            "baseline": 2
        },
        {
            "id": "notes",
            "label": "Notes",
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
                "rows"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "notes"
            ]
        }
    ],
    "sample": [
        {
            "id": "career_ladder_exit_interview_prep-rows-1",
            "name": "Rows primary",
            "category": "rows",
            "tags": [
                "career-ladder",
                "exit",
                "interview"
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
            "id": "career_ladder_exit_interview_prep-flags-2",
            "name": "Flags primary",
            "category": "flags",
            "tags": [
                "career-ladder",
                "exit",
                "interview"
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
            "id": "career_ladder_exit_interview_prep-totals-3",
            "name": "Totals primary",
            "category": "totals",
            "tags": [
                "career-ladder",
                "exit",
                "interview"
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
            "id": "career_ladder_exit_interview_prep-notes-4",
            "name": "Notes primary",
            "category": "notes",
            "tags": [
                "career-ladder",
                "exit",
                "interview"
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
            "id": "career_ladder_exit_interview_prep-rows-5",
            "name": "Rows backup",
            "category": "rows",
            "tags": [
                "career-ladder",
                "exit",
                "interview"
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
            "id": "career_ladder_exit_interview_prep-flags-6",
            "name": "Flags backup",
            "category": "flags",
            "tags": [
                "career-ladder",
                "exit",
                "interview"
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
            "id": "career_ladder_exit_interview_prep-totals-7",
            "name": "Totals backup",
            "category": "totals",
            "tags": [
                "career-ladder",
                "exit",
                "interview"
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
            "id": "career_ladder_exit_interview_prep-notes-8",
            "name": "Notes backup",
            "category": "notes",
            "tags": [
                "career-ladder",
                "exit",
                "interview"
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
