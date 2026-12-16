export const config = {
    "name": "dataset-audit-tracker-mcp",
    "title": "dataset audit tracker Tracker",
    "description": "Real local JSON analysis of dataset audit tracker in the AI Test Tools lane. 25 MCP tools, no paywall.",
    "prefix": "aitest_dataset_audit_tracker",
    "entity": "dataset audit tracker item",
    "categories": [
        {
            "id": "aitest",
            "label": "aitest",
            "baseline": 2
        },
        {
            "id": "tracker",
            "label": "tracker",
            "baseline": 2
        },
        {
            "id": "dataset-audit",
            "label": "dataset-audit",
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
        "label": "Days since activity",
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
                "aitest"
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
            "id": "aitest_dataset_audit_tracker-aitest-1",
            "name": "aitest primary",
            "category": "aitest",
            "tags": [
                "ai-test-tools",
                "dataset",
                "audit"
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
            "id": "aitest_dataset_audit_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "ai-test-tools",
                "dataset",
                "audit"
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
            "id": "aitest_dataset_audit_tracker-dataset-audit-3",
            "name": "dataset-audit primary",
            "category": "dataset-audit",
            "tags": [
                "ai-test-tools",
                "dataset",
                "audit"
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
            "id": "aitest_dataset_audit_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "ai-test-tools",
                "dataset",
                "audit"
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
            "id": "aitest_dataset_audit_tracker-aitest-5",
            "name": "aitest backup",
            "category": "aitest",
            "tags": [
                "ai-test-tools",
                "dataset",
                "audit"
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
            "id": "aitest_dataset_audit_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "ai-test-tools",
                "dataset",
                "audit"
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
            "id": "aitest_dataset_audit_tracker-dataset-audit-7",
            "name": "dataset-audit backup",
            "category": "dataset-audit",
            "tags": [
                "ai-test-tools",
                "dataset",
                "audit"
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
            "id": "aitest_dataset_audit_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "ai-test-tools",
                "dataset",
                "audit"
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
