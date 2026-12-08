export const config = {
    "name": "watershed-plan-guide-mcp",
    "title": "watershed plan guide Guide",
    "description": "Real local JSON analysis of watershed plan guide in the Water & Waste lane. 25 MCP tools, no paywall.",
    "prefix": "util_watershed_plan_guide",
    "entity": "watershed plan guide item",
    "categories": [
        {
            "id": "util",
            "label": "util",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "watershed-plan",
            "label": "watershed-plan",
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
                "util"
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
            "id": "util_watershed_plan_guide-util-1",
            "name": "util primary",
            "category": "util",
            "tags": [
                "water-waste",
                "watershed",
                "plan"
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
            "id": "util_watershed_plan_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "water-waste",
                "watershed",
                "plan"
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
            "id": "util_watershed_plan_guide-watershed-plan-3",
            "name": "watershed-plan primary",
            "category": "watershed-plan",
            "tags": [
                "water-waste",
                "watershed",
                "plan"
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
            "id": "util_watershed_plan_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "water-waste",
                "watershed",
                "plan"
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
            "id": "util_watershed_plan_guide-util-5",
            "name": "util backup",
            "category": "util",
            "tags": [
                "water-waste",
                "watershed",
                "plan"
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
            "id": "util_watershed_plan_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "water-waste",
                "watershed",
                "plan"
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
            "id": "util_watershed_plan_guide-watershed-plan-7",
            "name": "watershed-plan backup",
            "category": "watershed-plan",
            "tags": [
                "water-waste",
                "watershed",
                "plan"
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
            "id": "util_watershed_plan_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "water-waste",
                "watershed",
                "plan"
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
