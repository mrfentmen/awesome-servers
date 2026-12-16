export const config = {
    "name": "nursing-nclex-drill-mcp",
    "title": "Nursing Nclex Drill Audit",
    "description": "Real local JSON analysis of nursing nclex drill in the Test Prep lane. 25 MCP tools, no paywall.",
    "prefix": "test_prep_nursing_nclex_drill",
    "entity": "nursing nclex drill item",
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
            "id": "test_prep_nursing_nclex_drill-steps-1",
            "name": "Steps primary",
            "category": "steps",
            "tags": [
                "test-prep",
                "nursing",
                "nclex"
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
            "id": "test_prep_nursing_nclex_drill-tools-2",
            "name": "Tools primary",
            "category": "tools",
            "tags": [
                "test-prep",
                "nursing",
                "nclex"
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
            "id": "test_prep_nursing_nclex_drill-parts-3",
            "name": "Parts primary",
            "category": "parts",
            "tags": [
                "test-prep",
                "nursing",
                "nclex"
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
            "id": "test_prep_nursing_nclex_drill-safety-4",
            "name": "Safety primary",
            "category": "safety",
            "tags": [
                "test-prep",
                "nursing",
                "nclex"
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
            "id": "test_prep_nursing_nclex_drill-steps-5",
            "name": "Steps backup",
            "category": "steps",
            "tags": [
                "test-prep",
                "nursing",
                "nclex"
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
            "id": "test_prep_nursing_nclex_drill-tools-6",
            "name": "Tools backup",
            "category": "tools",
            "tags": [
                "test-prep",
                "nursing",
                "nclex"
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
            "id": "test_prep_nursing_nclex_drill-parts-7",
            "name": "Parts backup",
            "category": "parts",
            "tags": [
                "test-prep",
                "nursing",
                "nclex"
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
            "id": "test_prep_nursing_nclex_drill-safety-8",
            "name": "Safety backup",
            "category": "safety",
            "tags": [
                "test-prep",
                "nursing",
                "nclex"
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
