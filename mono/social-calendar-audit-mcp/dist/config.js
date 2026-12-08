export const config = {
    "name": "social-calendar-audit-mcp",
    "title": "social calendar audit Audit",
    "description": "Real local JSON analysis of social calendar audit in the Marketing & Sales lane. 25 MCP tools, no paywall.",
    "prefix": "mkt_social_calendar_audit",
    "entity": "social calendar audit item",
    "categories": [
        {
            "id": "mkt",
            "label": "mkt",
            "baseline": 2
        },
        {
            "id": "audit",
            "label": "audit",
            "baseline": 2
        },
        {
            "id": "social-calendar",
            "label": "social-calendar",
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
                "mkt"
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
            "id": "mkt_social_calendar_audit-mkt-1",
            "name": "mkt primary",
            "category": "mkt",
            "tags": [
                "marketing-sales",
                "social",
                "calendar"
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
            "id": "mkt_social_calendar_audit-audit-2",
            "name": "audit primary",
            "category": "audit",
            "tags": [
                "marketing-sales",
                "social",
                "calendar"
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
            "id": "mkt_social_calendar_audit-social-calendar-3",
            "name": "social-calendar primary",
            "category": "social-calendar",
            "tags": [
                "marketing-sales",
                "social",
                "calendar"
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
            "id": "mkt_social_calendar_audit-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "marketing-sales",
                "social",
                "calendar"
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
            "id": "mkt_social_calendar_audit-mkt-5",
            "name": "mkt backup",
            "category": "mkt",
            "tags": [
                "marketing-sales",
                "social",
                "calendar"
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
            "id": "mkt_social_calendar_audit-audit-6",
            "name": "audit backup",
            "category": "audit",
            "tags": [
                "marketing-sales",
                "social",
                "calendar"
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
            "id": "mkt_social_calendar_audit-social-calendar-7",
            "name": "social-calendar backup",
            "category": "social-calendar",
            "tags": [
                "marketing-sales",
                "social",
                "calendar"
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
            "id": "mkt_social_calendar_audit-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "marketing-sales",
                "social",
                "calendar"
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
