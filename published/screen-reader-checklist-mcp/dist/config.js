export const config = {
    "name": "screen-reader-checklist-mcp",
    "title": "screen reader checklist Checklist",
    "description": "Real local JSON analysis of screen reader checklist in the Accessibility & Disability lane. 25 MCP tools, no paywall.",
    "prefix": "access_screen_reader_checklist",
    "entity": "screen reader checklist item",
    "categories": [
        {
            "id": "access",
            "label": "access",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "screen-reader",
            "label": "screen-reader",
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
                "access"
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
            "id": "access_screen_reader_checklist-access-1",
            "name": "access primary",
            "category": "access",
            "tags": [
                "accessibility-disability",
                "screen",
                "reader"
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
            "id": "access_screen_reader_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "accessibility-disability",
                "screen",
                "reader"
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
            "id": "access_screen_reader_checklist-screen-reader-3",
            "name": "screen-reader primary",
            "category": "screen-reader",
            "tags": [
                "accessibility-disability",
                "screen",
                "reader"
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
            "id": "access_screen_reader_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "accessibility-disability",
                "screen",
                "reader"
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
            "id": "access_screen_reader_checklist-access-5",
            "name": "access backup",
            "category": "access",
            "tags": [
                "accessibility-disability",
                "screen",
                "reader"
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
            "id": "access_screen_reader_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "accessibility-disability",
                "screen",
                "reader"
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
            "id": "access_screen_reader_checklist-screen-reader-7",
            "name": "screen-reader backup",
            "category": "screen-reader",
            "tags": [
                "accessibility-disability",
                "screen",
                "reader"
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
            "id": "access_screen_reader_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "accessibility-disability",
                "screen",
                "reader"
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
