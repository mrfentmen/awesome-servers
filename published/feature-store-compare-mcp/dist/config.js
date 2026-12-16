export const config = {
    "name": "feature-store-compare-mcp",
    "title": "feature store compare Compare",
    "description": "Real local JSON analysis of feature store compare in the Data & AI Ops lane. 25 MCP tools, no paywall.",
    "prefix": "data_feature_store_compare",
    "entity": "feature store compare item",
    "categories": [
        {
            "id": "data",
            "label": "data",
            "baseline": 2
        },
        {
            "id": "compare",
            "label": "compare",
            "baseline": 2
        },
        {
            "id": "feature-store",
            "label": "feature-store",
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
            "id": "data_feature_store_compare-data-1",
            "name": "data primary",
            "category": "data",
            "tags": [
                "data-ai-ops",
                "feature",
                "store"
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
            "id": "data_feature_store_compare-compare-2",
            "name": "compare primary",
            "category": "compare",
            "tags": [
                "data-ai-ops",
                "feature",
                "store"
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
            "id": "data_feature_store_compare-feature-store-3",
            "name": "feature-store primary",
            "category": "feature-store",
            "tags": [
                "data-ai-ops",
                "feature",
                "store"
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
            "id": "data_feature_store_compare-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "data-ai-ops",
                "feature",
                "store"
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
            "id": "data_feature_store_compare-data-5",
            "name": "data backup",
            "category": "data",
            "tags": [
                "data-ai-ops",
                "feature",
                "store"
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
            "id": "data_feature_store_compare-compare-6",
            "name": "compare backup",
            "category": "compare",
            "tags": [
                "data-ai-ops",
                "feature",
                "store"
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
            "id": "data_feature_store_compare-feature-store-7",
            "name": "feature-store backup",
            "category": "feature-store",
            "tags": [
                "data-ai-ops",
                "feature",
                "store"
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
            "id": "data_feature_store_compare-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "data-ai-ops",
                "feature",
                "store"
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
