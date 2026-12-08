export const config = {
    "name": "baby-laundry-detergent-guide-mcp",
    "title": "Baby Laundry Detergent Guide Audit",
    "description": "Real local JSON analysis of baby laundry detergent guide in the Baby Prep lane. 25 MCP tools, no paywall.",
    "prefix": "baby_prep_baby_laundry_detergent_guide",
    "entity": "baby laundry detergent guide item",
    "categories": [
        {
            "id": "steps",
            "label": "Steps",
            "baseline": 2
        },
        {
            "id": "tools",
            "label": "Tools",
            "baseline": 2
        },
        {
            "id": "parts",
            "label": "Parts",
            "baseline": 2
        },
        {
            "id": "safety",
            "label": "Safety",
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
                "steps"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "safety"
            ]
        }
    ],
    "sample": [
        {
            "id": "baby_prep_baby_laundry_detergent_guide-steps-1",
            "name": "Steps primary",
            "category": "steps",
            "tags": [
                "baby-prep",
                "baby",
                "laundry"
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
            "id": "baby_prep_baby_laundry_detergent_guide-tools-2",
            "name": "Tools primary",
            "category": "tools",
            "tags": [
                "baby-prep",
                "baby",
                "laundry"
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
            "id": "baby_prep_baby_laundry_detergent_guide-parts-3",
            "name": "Parts primary",
            "category": "parts",
            "tags": [
                "baby-prep",
                "baby",
                "laundry"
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
            "id": "baby_prep_baby_laundry_detergent_guide-safety-4",
            "name": "Safety primary",
            "category": "safety",
            "tags": [
                "baby-prep",
                "baby",
                "laundry"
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
            "id": "baby_prep_baby_laundry_detergent_guide-steps-5",
            "name": "Steps backup",
            "category": "steps",
            "tags": [
                "baby-prep",
                "baby",
                "laundry"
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
            "id": "baby_prep_baby_laundry_detergent_guide-tools-6",
            "name": "Tools backup",
            "category": "tools",
            "tags": [
                "baby-prep",
                "baby",
                "laundry"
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
            "id": "baby_prep_baby_laundry_detergent_guide-parts-7",
            "name": "Parts backup",
            "category": "parts",
            "tags": [
                "baby-prep",
                "baby",
                "laundry"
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
            "id": "baby_prep_baby_laundry_detergent_guide-safety-8",
            "name": "Safety backup",
            "category": "safety",
            "tags": [
                "baby-prep",
                "baby",
                "laundry"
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
