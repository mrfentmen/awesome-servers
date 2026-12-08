export const config = {
    "name": "test-prep-sat-compare-mcp",
    "title": "test prep sat compare Compare",
    "description": "Real local JSON analysis of test prep sat compare in the Tutoring & Online Learning lane. 25 MCP tools, no paywall.",
    "prefix": "edtech_test_prep_sat_compare",
    "entity": "test prep sat compare item",
    "categories": [
        {
            "id": "edtech",
            "label": "edtech",
            "baseline": 2
        },
        {
            "id": "compare",
            "label": "compare",
            "baseline": 2
        },
        {
            "id": "test-prep-sat",
            "label": "test-prep-sat",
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
                "edtech"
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
            "id": "edtech_test_prep_sat_compare-edtech-1",
            "name": "edtech primary",
            "category": "edtech",
            "tags": [
                "tutoring-online-learning",
                "test",
                "prep"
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
            "id": "edtech_test_prep_sat_compare-compare-2",
            "name": "compare primary",
            "category": "compare",
            "tags": [
                "tutoring-online-learning",
                "test",
                "prep"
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
            "id": "edtech_test_prep_sat_compare-test-prep-sat-3",
            "name": "test-prep-sat primary",
            "category": "test-prep-sat",
            "tags": [
                "tutoring-online-learning",
                "test",
                "prep"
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
            "id": "edtech_test_prep_sat_compare-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "tutoring-online-learning",
                "test",
                "prep"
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
            "id": "edtech_test_prep_sat_compare-edtech-5",
            "name": "edtech backup",
            "category": "edtech",
            "tags": [
                "tutoring-online-learning",
                "test",
                "prep"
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
            "id": "edtech_test_prep_sat_compare-compare-6",
            "name": "compare backup",
            "category": "compare",
            "tags": [
                "tutoring-online-learning",
                "test",
                "prep"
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
            "id": "edtech_test_prep_sat_compare-test-prep-sat-7",
            "name": "test-prep-sat backup",
            "category": "test-prep-sat",
            "tags": [
                "tutoring-online-learning",
                "test",
                "prep"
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
            "id": "edtech_test_prep_sat_compare-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "tutoring-online-learning",
                "test",
                "prep"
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
