export const config = {
    "name": "supply-order-compare-mcp",
    "title": "supply order compare Compare",
    "description": "Real local JSON analysis of supply order compare in the Beauty & Body lane. 25 MCP tools, no paywall.",
    "prefix": "beauty_supply_order_compare",
    "entity": "supply order compare item",
    "categories": [
        {
            "id": "beauty",
            "label": "beauty",
            "baseline": 2
        },
        {
            "id": "compare",
            "label": "compare",
            "baseline": 2
        },
        {
            "id": "supply-order",
            "label": "supply-order",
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
                "beauty"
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
            "id": "beauty_supply_order_compare-beauty-1",
            "name": "beauty primary",
            "category": "beauty",
            "tags": [
                "beauty-body",
                "supply",
                "order"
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
            "id": "beauty_supply_order_compare-compare-2",
            "name": "compare primary",
            "category": "compare",
            "tags": [
                "beauty-body",
                "supply",
                "order"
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
            "id": "beauty_supply_order_compare-supply-order-3",
            "name": "supply-order primary",
            "category": "supply-order",
            "tags": [
                "beauty-body",
                "supply",
                "order"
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
            "id": "beauty_supply_order_compare-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "beauty-body",
                "supply",
                "order"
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
            "id": "beauty_supply_order_compare-beauty-5",
            "name": "beauty backup",
            "category": "beauty",
            "tags": [
                "beauty-body",
                "supply",
                "order"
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
            "id": "beauty_supply_order_compare-compare-6",
            "name": "compare backup",
            "category": "compare",
            "tags": [
                "beauty-body",
                "supply",
                "order"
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
            "id": "beauty_supply_order_compare-supply-order-7",
            "name": "supply-order backup",
            "category": "supply-order",
            "tags": [
                "beauty-body",
                "supply",
                "order"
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
            "id": "beauty_supply_order_compare-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "beauty-body",
                "supply",
                "order"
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
