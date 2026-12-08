export const config = {
    "name": "electrical-diy-led-retrofit-plan-index-mcp",
    "title": "LED Retrofit Plan Archive",
    "description": "Real local JSON analysis of led retrofit plan in the DIY Electrical lane. 25 MCP tools, no paywall.",
    "prefix": "electrical_diy_electrical_diy_led_retrofit_plan_index",
    "entity": "led retrofit plan item",
    "categories": [
        {
            "id": "records",
            "label": "Records",
            "baseline": 2
        },
        {
            "id": "tags",
            "label": "Tags",
            "baseline": 2
        },
        {
            "id": "history",
            "label": "History",
            "baseline": 2
        },
        {
            "id": "exports",
            "label": "Exports",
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
                "records"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "exports"
            ]
        }
    ],
    "sample": [
        {
            "id": "electrical_diy_electrical_diy_led_retrofit_plan_index-records-1",
            "name": "Records primary",
            "category": "records",
            "tags": [
                "diy-electrical",
                "electrical",
                "diy"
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
            "id": "electrical_diy_electrical_diy_led_retrofit_plan_index-tags-2",
            "name": "Tags primary",
            "category": "tags",
            "tags": [
                "diy-electrical",
                "electrical",
                "diy"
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
            "id": "electrical_diy_electrical_diy_led_retrofit_plan_index-history-3",
            "name": "History primary",
            "category": "history",
            "tags": [
                "diy-electrical",
                "electrical",
                "diy"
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
            "id": "electrical_diy_electrical_diy_led_retrofit_plan_index-exports-4",
            "name": "Exports primary",
            "category": "exports",
            "tags": [
                "diy-electrical",
                "electrical",
                "diy"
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
            "id": "electrical_diy_electrical_diy_led_retrofit_plan_index-records-5",
            "name": "Records backup",
            "category": "records",
            "tags": [
                "diy-electrical",
                "electrical",
                "diy"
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
            "id": "electrical_diy_electrical_diy_led_retrofit_plan_index-tags-6",
            "name": "Tags backup",
            "category": "tags",
            "tags": [
                "diy-electrical",
                "electrical",
                "diy"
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
            "id": "electrical_diy_electrical_diy_led_retrofit_plan_index-history-7",
            "name": "History backup",
            "category": "history",
            "tags": [
                "diy-electrical",
                "electrical",
                "diy"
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
            "id": "electrical_diy_electrical_diy_led_retrofit_plan_index-exports-8",
            "name": "Exports backup",
            "category": "exports",
            "tags": [
                "diy-electrical",
                "electrical",
                "diy"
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
