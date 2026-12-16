export const config = {
    "name": "credit-score-guide-mcp",
    "title": "credit-score guide Guide",
    "description": "Real local JSON analysis of credit-score guide in the Personal Finance lane. 25 MCP tools, no paywall.",
    "prefix": "finance_credit_score_guide",
    "entity": "credit-score guide item",
    "categories": [
        {
            "id": "finance",
            "label": "finance",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "credit-score",
            "label": "credit-score",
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
                "finance"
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
            "id": "finance_credit_score_guide-finance-1",
            "name": "finance primary",
            "category": "finance",
            "tags": [
                "personal-finance",
                "credit",
                "score"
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
            "id": "finance_credit_score_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "personal-finance",
                "credit",
                "score"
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
            "id": "finance_credit_score_guide-credit-score-3",
            "name": "credit-score primary",
            "category": "credit-score",
            "tags": [
                "personal-finance",
                "credit",
                "score"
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
            "id": "finance_credit_score_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "personal-finance",
                "credit",
                "score"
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
            "id": "finance_credit_score_guide-finance-5",
            "name": "finance backup",
            "category": "finance",
            "tags": [
                "personal-finance",
                "credit",
                "score"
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
            "id": "finance_credit_score_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "personal-finance",
                "credit",
                "score"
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
            "id": "finance_credit_score_guide-credit-score-7",
            "name": "credit-score backup",
            "category": "credit-score",
            "tags": [
                "personal-finance",
                "credit",
                "score"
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
            "id": "finance_credit_score_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "personal-finance",
                "credit",
                "score"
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
