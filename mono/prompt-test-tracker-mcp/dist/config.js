export const config = {
    "name": "prompt-test-tracker-mcp",
    "title": "prompt test tracker Tracker",
    "description": "Real local JSON analysis of prompt test tracker in the AI Test Tools lane. 25 MCP tools, no paywall.",
    "prefix": "aitest_prompt_test_tracker",
    "entity": "prompt test tracker item",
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
            "id": "prompt-test",
            "label": "prompt-test",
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
            "id": "aitest_prompt_test_tracker-aitest-1",
            "name": "aitest primary",
            "category": "aitest",
            "tags": [
                "ai-test-tools",
                "prompt",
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
            "id": "aitest_prompt_test_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "ai-test-tools",
                "prompt",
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
            "id": "aitest_prompt_test_tracker-prompt-test-3",
            "name": "prompt-test primary",
            "category": "prompt-test",
            "tags": [
                "ai-test-tools",
                "prompt",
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
            "id": "aitest_prompt_test_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "ai-test-tools",
                "prompt",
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
            "id": "aitest_prompt_test_tracker-aitest-5",
            "name": "aitest backup",
            "category": "aitest",
            "tags": [
                "ai-test-tools",
                "prompt",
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
            "id": "aitest_prompt_test_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "ai-test-tools",
                "prompt",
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
            "id": "aitest_prompt_test_tracker-prompt-test-7",
            "name": "prompt-test backup",
            "category": "prompt-test",
            "tags": [
                "ai-test-tools",
                "prompt",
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
            "id": "aitest_prompt_test_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "ai-test-tools",
                "prompt",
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
