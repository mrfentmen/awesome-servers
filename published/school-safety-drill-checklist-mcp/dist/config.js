export const config = {
    "name": "school-safety-drill-checklist-mcp",
    "title": "school safety drill checklist Checklist",
    "description": "Real local JSON analysis of school safety drill checklist in the K-12 Schools lane. 25 MCP tools, no paywall.",
    "prefix": "k12_school_safety_drill_checklist",
    "entity": "school safety drill checklist item",
    "categories": [
        {
            "id": "k12",
            "label": "k12",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "school-safety-drill",
            "label": "school-safety-drill",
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
            "id": "k12_school_safety_drill_checklist-k12-1",
            "name": "k12 primary",
            "category": "k12",
            "tags": [
                "k-12-schools",
                "school",
                "safety"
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
            "id": "k12_school_safety_drill_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "k-12-schools",
                "school",
                "safety"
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
            "id": "k12_school_safety_drill_checklist-school-safety-drill-3",
            "name": "school-safety-drill primary",
            "category": "school-safety-drill",
            "tags": [
                "k-12-schools",
                "school",
                "safety"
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
            "id": "k12_school_safety_drill_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "k-12-schools",
                "school",
                "safety"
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
            "id": "k12_school_safety_drill_checklist-k12-5",
            "name": "k12 backup",
            "category": "k12",
            "tags": [
                "k-12-schools",
                "school",
                "safety"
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
            "id": "k12_school_safety_drill_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "k-12-schools",
                "school",
                "safety"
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
            "id": "k12_school_safety_drill_checklist-school-safety-drill-7",
            "name": "school-safety-drill backup",
            "category": "school-safety-drill",
            "tags": [
                "k-12-schools",
                "school",
                "safety"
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
            "id": "k12_school_safety_drill_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "k-12-schools",
                "school",
                "safety"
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
