export const config = {
    "name": "retainer-billing-tracker-mcp",
    "title": "retainer billing tracker Tracker",
    "description": "Real local JSON analysis of retainer billing tracker in the Legal & Compliance Ops lane. 25 MCP tools, no paywall.",
    "prefix": "legalops_retainer_billing_tracker",
    "entity": "retainer billing tracker item",
    "categories": [
        {
            "id": "legalops",
            "label": "legalops",
            "baseline": 2
        },
        {
            "id": "tracker",
            "label": "tracker",
            "baseline": 2
        },
        {
            "id": "retainer-billing",
            "label": "retainer-billing",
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
        "label": "Days since activity",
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
                "legalops"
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
            "id": "legalops_retainer_billing_tracker-legalops-1",
            "name": "legalops primary",
            "category": "legalops",
            "tags": [
                "legal-compliance-ops",
                "retainer",
                "billing"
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
            "id": "legalops_retainer_billing_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "legal-compliance-ops",
                "retainer",
                "billing"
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
            "id": "legalops_retainer_billing_tracker-retainer-billing-3",
            "name": "retainer-billing primary",
            "category": "retainer-billing",
            "tags": [
                "legal-compliance-ops",
                "retainer",
                "billing"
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
            "id": "legalops_retainer_billing_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "legal-compliance-ops",
                "retainer",
                "billing"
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
            "id": "legalops_retainer_billing_tracker-legalops-5",
            "name": "legalops backup",
            "category": "legalops",
            "tags": [
                "legal-compliance-ops",
                "retainer",
                "billing"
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
            "id": "legalops_retainer_billing_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "legal-compliance-ops",
                "retainer",
                "billing"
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
            "id": "legalops_retainer_billing_tracker-retainer-billing-7",
            "name": "retainer-billing backup",
            "category": "retainer-billing",
            "tags": [
                "legal-compliance-ops",
                "retainer",
                "billing"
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
            "id": "legalops_retainer_billing_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "legal-compliance-ops",
                "retainer",
                "billing"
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
