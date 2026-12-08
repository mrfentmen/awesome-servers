export const config = {
    "name": "backflow-test-checklist-mcp",
    "title": "backflow test checklist Checklist",
    "description": "Real local JSON analysis of backflow test checklist in the Water & Waste lane. 25 MCP tools, no paywall.",
    "prefix": "util_backflow_test_checklist",
    "entity": "backflow test checklist item",
    "categories": [
        {
            "id": "util",
            "label": "util",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "backflow-test",
            "label": "backflow-test",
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
            "id": "util_backflow_test_checklist-util-1",
            "name": "util primary",
            "category": "util",
            "tags": [
                "water-waste",
                "backflow",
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
            "id": "util_backflow_test_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "water-waste",
                "backflow",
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
            "id": "util_backflow_test_checklist-backflow-test-3",
            "name": "backflow-test primary",
            "category": "backflow-test",
            "tags": [
                "water-waste",
                "backflow",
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
            "id": "util_backflow_test_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "water-waste",
                "backflow",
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
            "id": "util_backflow_test_checklist-util-5",
            "name": "util backup",
            "category": "util",
            "tags": [
                "water-waste",
                "backflow",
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
            "id": "util_backflow_test_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "water-waste",
                "backflow",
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
            "id": "util_backflow_test_checklist-backflow-test-7",
            "name": "backflow-test backup",
            "category": "backflow-test",
            "tags": [
                "water-waste",
                "backflow",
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
            "id": "util_backflow_test_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "water-waste",
                "backflow",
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
