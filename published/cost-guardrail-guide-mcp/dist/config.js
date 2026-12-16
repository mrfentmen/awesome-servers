export const config = {
    "name": "cost-guardrail-guide-mcp",
    "title": "cost guardrail guide Guide",
    "description": "Real local JSON analysis of cost guardrail guide in the Data & AI Ops lane. 25 MCP tools, no paywall.",
    "prefix": "data_cost_guardrail_guide",
    "entity": "cost guardrail guide item",
    "categories": [
        {
            "id": "data",
            "label": "data",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "cost-guardrail",
            "label": "cost-guardrail",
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
                "data"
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
            "id": "data_cost_guardrail_guide-data-1",
            "name": "data primary",
            "category": "data",
            "tags": [
                "data-ai-ops",
                "cost",
                "guardrail"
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
            "id": "data_cost_guardrail_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "data-ai-ops",
                "cost",
                "guardrail"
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
            "id": "data_cost_guardrail_guide-cost-guardrail-3",
            "name": "cost-guardrail primary",
            "category": "cost-guardrail",
            "tags": [
                "data-ai-ops",
                "cost",
                "guardrail"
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
            "id": "data_cost_guardrail_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "data-ai-ops",
                "cost",
                "guardrail"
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
            "id": "data_cost_guardrail_guide-data-5",
            "name": "data backup",
            "category": "data",
            "tags": [
                "data-ai-ops",
                "cost",
                "guardrail"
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
            "id": "data_cost_guardrail_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "data-ai-ops",
                "cost",
                "guardrail"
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
            "id": "data_cost_guardrail_guide-cost-guardrail-7",
            "name": "cost-guardrail backup",
            "category": "cost-guardrail",
            "tags": [
                "data-ai-ops",
                "cost",
                "guardrail"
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
            "id": "data_cost_guardrail_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "data-ai-ops",
                "cost",
                "guardrail"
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
