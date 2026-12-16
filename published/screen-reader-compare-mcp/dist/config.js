export const config = {
    "name": "screen-reader-compare-mcp",
    "title": "screen reader compare Compare",
    "description": "Real local JSON analysis of screen reader compare in the Accessibility & Disability lane. 25 MCP tools, no paywall.",
    "prefix": "access_screen_reader_compare",
    "entity": "screen reader compare item",
    "categories": [
        {
            "id": "access",
            "label": "access",
            "baseline": 2
        },
        {
            "id": "compare",
            "label": "compare",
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
            "id": "access_screen_reader_compare-access-1",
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
            "id": "access_screen_reader_compare-compare-2",
            "name": "compare primary",
            "category": "compare",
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
            "id": "access_screen_reader_compare-screen-reader-3",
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
            "id": "access_screen_reader_compare-mcp-4",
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
            "id": "access_screen_reader_compare-access-5",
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
            "id": "access_screen_reader_compare-compare-6",
            "name": "compare backup",
            "category": "compare",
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
            "id": "access_screen_reader_compare-screen-reader-7",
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
            "id": "access_screen_reader_compare-mcp-8",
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
