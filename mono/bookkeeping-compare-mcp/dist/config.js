export const config = {
    "name": "bookkeeping-compare-mcp",
    "title": "bookkeeping compare Compare",
    "description": "Real local JSON analysis of bookkeeping compare in the Money & Books lane. 25 MCP tools, no paywall.",
    "prefix": "money_bookkeeping_compare",
    "entity": "bookkeeping compare item",
    "categories": [
        {
            "id": "money",
            "label": "money",
            "baseline": 2
        },
        {
            "id": "compare",
            "label": "compare",
            "baseline": 2
        },
        {
            "id": "bookkeeping",
            "label": "bookkeeping",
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
                "money"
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
            "id": "money_bookkeeping_compare-money-1",
            "name": "money primary",
            "category": "money",
            "tags": [
                "money-books",
                "bookkeeping",
                "compare"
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
            "id": "money_bookkeeping_compare-compare-2",
            "name": "compare primary",
            "category": "compare",
            "tags": [
                "money-books",
                "bookkeeping",
                "compare"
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
            "id": "money_bookkeeping_compare-bookkeeping-3",
            "name": "bookkeeping primary",
            "category": "bookkeeping",
            "tags": [
                "money-books",
                "bookkeeping",
                "compare"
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
            "id": "money_bookkeeping_compare-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "money-books",
                "bookkeeping",
                "compare"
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
            "id": "money_bookkeeping_compare-money-5",
            "name": "money backup",
            "category": "money",
            "tags": [
                "money-books",
                "bookkeeping",
                "compare"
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
            "id": "money_bookkeeping_compare-compare-6",
            "name": "compare backup",
            "category": "compare",
            "tags": [
                "money-books",
                "bookkeeping",
                "compare"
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
            "id": "money_bookkeeping_compare-bookkeeping-7",
            "name": "bookkeeping backup",
            "category": "bookkeeping",
            "tags": [
                "money-books",
                "bookkeeping",
                "compare"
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
            "id": "money_bookkeeping_compare-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "money-books",
                "bookkeeping",
                "compare"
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
