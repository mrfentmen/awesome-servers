export const config = {
    "name": "boston-marathon-training-index-mcp",
    "title": "Marathon Training Archive",
    "description": "Real local JSON analysis of marathon training in the Boston lane. 25 MCP tools, no paywall.",
    "prefix": "boston_boston_marathon_training_index",
    "entity": "marathon training item",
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
            "id": "boston_boston_marathon_training_index-records-1",
            "name": "Records primary",
            "category": "records",
            "tags": [
                "boston",
                "boston",
                "marathon"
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
            "id": "boston_boston_marathon_training_index-tags-2",
            "name": "Tags primary",
            "category": "tags",
            "tags": [
                "boston",
                "boston",
                "marathon"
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
            "id": "boston_boston_marathon_training_index-history-3",
            "name": "History primary",
            "category": "history",
            "tags": [
                "boston",
                "boston",
                "marathon"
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
            "id": "boston_boston_marathon_training_index-exports-4",
            "name": "Exports primary",
            "category": "exports",
            "tags": [
                "boston",
                "boston",
                "marathon"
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
            "id": "boston_boston_marathon_training_index-records-5",
            "name": "Records backup",
            "category": "records",
            "tags": [
                "boston",
                "boston",
                "marathon"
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
            "id": "boston_boston_marathon_training_index-tags-6",
            "name": "Tags backup",
            "category": "tags",
            "tags": [
                "boston",
                "boston",
                "marathon"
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
            "id": "boston_boston_marathon_training_index-history-7",
            "name": "History backup",
            "category": "history",
            "tags": [
                "boston",
                "boston",
                "marathon"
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
            "id": "boston_boston_marathon_training_index-exports-8",
            "name": "Exports backup",
            "category": "exports",
            "tags": [
                "boston",
                "boston",
                "marathon"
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
