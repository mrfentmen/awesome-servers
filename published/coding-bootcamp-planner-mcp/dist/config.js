export const config = {
    "name": "coding-bootcamp-planner-mcp",
    "title": "coding bootcamp planner Planner",
    "description": "Real local JSON analysis of coding bootcamp planner in the Tutoring & Online Learning lane. 25 MCP tools, no paywall.",
    "prefix": "edtech_coding_bootcamp_planner",
    "entity": "coding bootcamp planner item",
    "categories": [
        {
            "id": "edtech",
            "label": "edtech",
            "baseline": 2
        },
        {
            "id": "planner",
            "label": "planner",
            "baseline": 2
        },
        {
            "id": "coding-bootcamp",
            "label": "coding-bootcamp",
            "baseline": 2
        },
        {
            "id": "mcp",
            "label": "mcp",
            "baseline": 2
        }
    ],
    "metric": {
        "id": "days_to_expiry",
        "label": "Days to deadline",
        "unit": "days",
        "target": 30,
        "direction": "higher"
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
            "id": "edtech_coding_bootcamp_planner-edtech-1",
            "name": "edtech primary",
            "category": "edtech",
            "tags": [
                "tutoring-online-learning",
                "coding",
                "bootcamp"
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
            "id": "edtech_coding_bootcamp_planner-planner-2",
            "name": "planner primary",
            "category": "planner",
            "tags": [
                "tutoring-online-learning",
                "coding",
                "bootcamp"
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
            "id": "edtech_coding_bootcamp_planner-coding-bootcamp-3",
            "name": "coding-bootcamp primary",
            "category": "coding-bootcamp",
            "tags": [
                "tutoring-online-learning",
                "coding",
                "bootcamp"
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
            "id": "edtech_coding_bootcamp_planner-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "tutoring-online-learning",
                "coding",
                "bootcamp"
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
            "id": "edtech_coding_bootcamp_planner-edtech-5",
            "name": "edtech backup",
            "category": "edtech",
            "tags": [
                "tutoring-online-learning",
                "coding",
                "bootcamp"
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
            "id": "edtech_coding_bootcamp_planner-planner-6",
            "name": "planner backup",
            "category": "planner",
            "tags": [
                "tutoring-online-learning",
                "coding",
                "bootcamp"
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
            "id": "edtech_coding_bootcamp_planner-coding-bootcamp-7",
            "name": "coding-bootcamp backup",
            "category": "coding-bootcamp",
            "tags": [
                "tutoring-online-learning",
                "coding",
                "bootcamp"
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
            "id": "edtech_coding_bootcamp_planner-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "tutoring-online-learning",
                "coding",
                "bootcamp"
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
