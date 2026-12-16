export const config = {
    "name": "credit-card-audit-mcp",
    "title": "credit-card audit Audit",
    "description": "Real local JSON analysis of credit-card audit in the Personal Finance lane. 25 MCP tools, no paywall.",
    "prefix": "finance_credit_card_audit",
    "entity": "credit-card audit item",
    "categories": [
        {
            "id": "finance",
            "label": "finance",
            "baseline": 2
        },
        {
            "id": "audit",
            "label": "audit",
            "baseline": 2
        },
        {
            "id": "credit-card",
            "label": "credit-card",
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
            "id": "finance_credit_card_audit-finance-1",
            "name": "finance primary",
            "category": "finance",
            "tags": [
                "personal-finance",
                "credit",
                "card"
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
            "id": "finance_credit_card_audit-audit-2",
            "name": "audit primary",
            "category": "audit",
            "tags": [
                "personal-finance",
                "credit",
                "card"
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
            "id": "finance_credit_card_audit-credit-card-3",
            "name": "credit-card primary",
            "category": "credit-card",
            "tags": [
                "personal-finance",
                "credit",
                "card"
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
            "id": "finance_credit_card_audit-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "personal-finance",
                "credit",
                "card"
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
            "id": "finance_credit_card_audit-finance-5",
            "name": "finance backup",
            "category": "finance",
            "tags": [
                "personal-finance",
                "credit",
                "card"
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
            "id": "finance_credit_card_audit-audit-6",
            "name": "audit backup",
            "category": "audit",
            "tags": [
                "personal-finance",
                "credit",
                "card"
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
            "id": "finance_credit_card_audit-credit-card-7",
            "name": "credit-card backup",
            "category": "credit-card",
            "tags": [
                "personal-finance",
                "credit",
                "card"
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
            "id": "finance_credit_card_audit-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "personal-finance",
                "credit",
                "card"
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
