export const config = {
    "name": "code-review-tracker-mcp",
    "title": "code review tracker Tracker",
    "description": "Real local JSON analysis of code review tracker in the Software & DevOps lane. 25 MCP tools, no paywall.",
    "prefix": "dev_code_review_tracker",
    "entity": "code review tracker item",
    "categories": [
        {
            "id": "dev",
            "label": "dev",
            "baseline": 2
        },
        {
            "id": "tracker",
            "label": "tracker",
            "baseline": 2
        },
        {
            "id": "code-review",
            "label": "code-review",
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
                "dev"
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
            "id": "dev_code_review_tracker-dev-1",
            "name": "dev primary",
            "category": "dev",
            "tags": [
                "software-devops",
                "code",
                "review"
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
            "id": "dev_code_review_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "software-devops",
                "code",
                "review"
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
            "id": "dev_code_review_tracker-code-review-3",
            "name": "code-review primary",
            "category": "code-review",
            "tags": [
                "software-devops",
                "code",
                "review"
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
            "id": "dev_code_review_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "software-devops",
                "code",
                "review"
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
            "id": "dev_code_review_tracker-dev-5",
            "name": "dev backup",
            "category": "dev",
            "tags": [
                "software-devops",
                "code",
                "review"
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
            "id": "dev_code_review_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "software-devops",
                "code",
                "review"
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
            "id": "dev_code_review_tracker-code-review-7",
            "name": "code-review backup",
            "category": "code-review",
            "tags": [
                "software-devops",
                "code",
                "review"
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
            "id": "dev_code_review_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "software-devops",
                "code",
                "review"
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
