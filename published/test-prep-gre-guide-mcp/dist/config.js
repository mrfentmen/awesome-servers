export const config = {
    "name": "test-prep-gre-guide-mcp",
    "title": "test prep gre guide Guide",
    "description": "Real local JSON analysis of test prep gre guide in the Tutoring & Online Learning lane. 25 MCP tools, no paywall.",
    "prefix": "edtech_test_prep_gre_guide",
    "entity": "test prep gre guide item",
    "categories": [
        {
            "id": "edtech",
            "label": "edtech",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "test-prep-gre",
            "label": "test-prep-gre",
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
            "id": "edtech_test_prep_gre_guide-edtech-1",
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
            "id": "edtech_test_prep_gre_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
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
            "id": "edtech_test_prep_gre_guide-test-prep-gre-3",
            "name": "test-prep-gre primary",
            "category": "test-prep-gre",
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
            "id": "edtech_test_prep_gre_guide-mcp-4",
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
            "id": "edtech_test_prep_gre_guide-edtech-5",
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
            "id": "edtech_test_prep_gre_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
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
            "id": "edtech_test_prep_gre_guide-test-prep-gre-7",
            "name": "test-prep-gre backup",
            "category": "test-prep-gre",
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
            "id": "edtech_test_prep_gre_guide-mcp-8",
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
