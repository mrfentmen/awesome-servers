export const config = {
    "name": "pricing-test-audit-mcp",
    "title": "pricing test audit Audit",
    "description": "Real local JSON analysis of pricing test audit in the Marketing & Sales lane. 25 MCP tools, no paywall.",
    "prefix": "mkt_pricing_test_audit",
    "entity": "pricing test audit item",
    "categories": [
        {
            "id": "mkt",
            "label": "mkt",
            "baseline": 2
        },
        {
            "id": "audit",
            "label": "audit",
            "baseline": 2
        },
        {
            "id": "pricing-test",
            "label": "pricing-test",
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
                "mkt"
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
            "id": "mkt_pricing_test_audit-mkt-1",
            "name": "mkt primary",
            "category": "mkt",
            "tags": [
                "marketing-sales",
                "pricing",
                "test"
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
            "id": "mkt_pricing_test_audit-audit-2",
            "name": "audit primary",
            "category": "audit",
            "tags": [
                "marketing-sales",
                "pricing",
                "test"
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
            "id": "mkt_pricing_test_audit-pricing-test-3",
            "name": "pricing-test primary",
            "category": "pricing-test",
            "tags": [
                "marketing-sales",
                "pricing",
                "test"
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
            "id": "mkt_pricing_test_audit-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "marketing-sales",
                "pricing",
                "test"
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
            "id": "mkt_pricing_test_audit-mkt-5",
            "name": "mkt backup",
            "category": "mkt",
            "tags": [
                "marketing-sales",
                "pricing",
                "test"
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
            "id": "mkt_pricing_test_audit-audit-6",
            "name": "audit backup",
            "category": "audit",
            "tags": [
                "marketing-sales",
                "pricing",
                "test"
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
            "id": "mkt_pricing_test_audit-pricing-test-7",
            "name": "pricing-test backup",
            "category": "pricing-test",
            "tags": [
                "marketing-sales",
                "pricing",
                "test"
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
            "id": "mkt_pricing_test_audit-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "marketing-sales",
                "pricing",
                "test"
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
