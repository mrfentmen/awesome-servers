export const config = {
    "name": "invoice-chase-audit-mcp",
    "title": "invoice chase audit Audit",
    "description": "Real local JSON analysis of invoice chase audit in the Money & Books lane. 25 MCP tools, no paywall.",
    "prefix": "money_invoice_chase_audit",
    "entity": "invoice chase audit item",
    "categories": [
        {
            "id": "money",
            "label": "money",
            "baseline": 2
        },
        {
            "id": "audit",
            "label": "audit",
            "baseline": 2
        },
        {
            "id": "invoice-chase",
            "label": "invoice-chase",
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
            "id": "money_invoice_chase_audit-money-1",
            "name": "money primary",
            "category": "money",
            "tags": [
                "money-books",
                "invoice",
                "chase"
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
            "id": "money_invoice_chase_audit-audit-2",
            "name": "audit primary",
            "category": "audit",
            "tags": [
                "money-books",
                "invoice",
                "chase"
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
            "id": "money_invoice_chase_audit-invoice-chase-3",
            "name": "invoice-chase primary",
            "category": "invoice-chase",
            "tags": [
                "money-books",
                "invoice",
                "chase"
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
            "id": "money_invoice_chase_audit-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "money-books",
                "invoice",
                "chase"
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
            "id": "money_invoice_chase_audit-money-5",
            "name": "money backup",
            "category": "money",
            "tags": [
                "money-books",
                "invoice",
                "chase"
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
            "id": "money_invoice_chase_audit-audit-6",
            "name": "audit backup",
            "category": "audit",
            "tags": [
                "money-books",
                "invoice",
                "chase"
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
            "id": "money_invoice_chase_audit-invoice-chase-7",
            "name": "invoice-chase backup",
            "category": "invoice-chase",
            "tags": [
                "money-books",
                "invoice",
                "chase"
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
            "id": "money_invoice_chase_audit-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "money-books",
                "invoice",
                "chase"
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
