export const config = {
    "name": "expense-report-checklist-mcp",
    "title": "expense report checklist Checklist",
    "description": "Real local JSON analysis of expense report checklist in the Money & Books lane. 25 MCP tools, no paywall.",
    "prefix": "money_expense_report_checklist",
    "entity": "expense report checklist item",
    "categories": [
        {
            "id": "money",
            "label": "money",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "expense-report",
            "label": "expense-report",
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
            "id": "money_expense_report_checklist-money-1",
            "name": "money primary",
            "category": "money",
            "tags": [
                "money-books",
                "expense",
                "report"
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
            "id": "money_expense_report_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "money-books",
                "expense",
                "report"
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
            "id": "money_expense_report_checklist-expense-report-3",
            "name": "expense-report primary",
            "category": "expense-report",
            "tags": [
                "money-books",
                "expense",
                "report"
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
            "id": "money_expense_report_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "money-books",
                "expense",
                "report"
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
            "id": "money_expense_report_checklist-money-5",
            "name": "money backup",
            "category": "money",
            "tags": [
                "money-books",
                "expense",
                "report"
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
            "id": "money_expense_report_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "money-books",
                "expense",
                "report"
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
            "id": "money_expense_report_checklist-expense-report-7",
            "name": "expense-report backup",
            "category": "expense-report",
            "tags": [
                "money-books",
                "expense",
                "report"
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
            "id": "money_expense_report_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "money-books",
                "expense",
                "report"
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
