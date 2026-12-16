export const config = {
    "name": "apprenticeship-guide-mcp",
    "title": "apprenticeship guide Guide",
    "description": "Real local JSON analysis of apprenticeship guide in the Work & Trades lane. 25 MCP tools, no paywall.",
    "prefix": "work_apprenticeship_guide",
    "entity": "apprenticeship guide item",
    "categories": [
        {
            "id": "work",
            "label": "work",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "apprenticeship",
            "label": "apprenticeship",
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
                "work"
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
            "id": "work_apprenticeship_guide-work-1",
            "name": "work primary",
            "category": "work",
            "tags": [
                "work-trades",
                "apprenticeship",
                "guide"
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
            "id": "work_apprenticeship_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "work-trades",
                "apprenticeship",
                "guide"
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
            "id": "work_apprenticeship_guide-apprenticeship-3",
            "name": "apprenticeship primary",
            "category": "apprenticeship",
            "tags": [
                "work-trades",
                "apprenticeship",
                "guide"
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
            "id": "work_apprenticeship_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "work-trades",
                "apprenticeship",
                "guide"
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
            "id": "work_apprenticeship_guide-work-5",
            "name": "work backup",
            "category": "work",
            "tags": [
                "work-trades",
                "apprenticeship",
                "guide"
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
            "id": "work_apprenticeship_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "work-trades",
                "apprenticeship",
                "guide"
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
            "id": "work_apprenticeship_guide-apprenticeship-7",
            "name": "apprenticeship backup",
            "category": "apprenticeship",
            "tags": [
                "work-trades",
                "apprenticeship",
                "guide"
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
            "id": "work_apprenticeship_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "work-trades",
                "apprenticeship",
                "guide"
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
