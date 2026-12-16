export const config = {
    "name": "financial-aid-audit-mcp",
    "title": "financial aid audit Audit",
    "description": "Real local JSON analysis of financial aid audit in the Universities lane. 25 MCP tools, no paywall.",
    "prefix": "highered_financial_aid_audit",
    "entity": "financial aid audit item",
    "categories": [
        {
            "id": "highered",
            "label": "highered",
            "baseline": 2
        },
        {
            "id": "audit",
            "label": "audit",
            "baseline": 2
        },
        {
            "id": "financial-aid",
            "label": "financial-aid",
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
                "highered"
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
            "id": "highered_financial_aid_audit-highered-1",
            "name": "highered primary",
            "category": "highered",
            "tags": [
                "universities",
                "financial",
                "aid"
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
            "id": "highered_financial_aid_audit-audit-2",
            "name": "audit primary",
            "category": "audit",
            "tags": [
                "universities",
                "financial",
                "aid"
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
            "id": "highered_financial_aid_audit-financial-aid-3",
            "name": "financial-aid primary",
            "category": "financial-aid",
            "tags": [
                "universities",
                "financial",
                "aid"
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
            "id": "highered_financial_aid_audit-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "universities",
                "financial",
                "aid"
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
            "id": "highered_financial_aid_audit-highered-5",
            "name": "highered backup",
            "category": "highered",
            "tags": [
                "universities",
                "financial",
                "aid"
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
            "id": "highered_financial_aid_audit-audit-6",
            "name": "audit backup",
            "category": "audit",
            "tags": [
                "universities",
                "financial",
                "aid"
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
            "id": "highered_financial_aid_audit-financial-aid-7",
            "name": "financial-aid backup",
            "category": "financial-aid",
            "tags": [
                "universities",
                "financial",
                "aid"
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
            "id": "highered_financial_aid_audit-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "universities",
                "financial",
                "aid"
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
