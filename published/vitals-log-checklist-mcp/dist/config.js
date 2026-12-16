export const config = {
    "name": "vitals-log-checklist-mcp",
    "title": "vitals log checklist Checklist",
    "description": "Real local JSON analysis of vitals log checklist in the Health & Care Work lane. 25 MCP tools, no paywall.",
    "prefix": "care_vitals_log_checklist",
    "entity": "vitals log checklist item",
    "categories": [
        {
            "id": "care",
            "label": "care",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "vitals-log",
            "label": "vitals-log",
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
                "care"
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
            "id": "care_vitals_log_checklist-care-1",
            "name": "care primary",
            "category": "care",
            "tags": [
                "health-care-work",
                "vitals",
                "log"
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
            "id": "care_vitals_log_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "health-care-work",
                "vitals",
                "log"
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
            "id": "care_vitals_log_checklist-vitals-log-3",
            "name": "vitals-log primary",
            "category": "vitals-log",
            "tags": [
                "health-care-work",
                "vitals",
                "log"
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
            "id": "care_vitals_log_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "health-care-work",
                "vitals",
                "log"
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
            "id": "care_vitals_log_checklist-care-5",
            "name": "care backup",
            "category": "care",
            "tags": [
                "health-care-work",
                "vitals",
                "log"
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
            "id": "care_vitals_log_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "health-care-work",
                "vitals",
                "log"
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
            "id": "care_vitals_log_checklist-vitals-log-7",
            "name": "vitals-log backup",
            "category": "vitals-log",
            "tags": [
                "health-care-work",
                "vitals",
                "log"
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
            "id": "care_vitals_log_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "health-care-work",
                "vitals",
                "log"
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
