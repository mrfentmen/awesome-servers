export const config = {
    "name": "interviews-star-story-bank-index-mcp",
    "title": "STAR Story Bank Archive",
    "description": "Real local JSON analysis of star story bank in the Interviews lane. 25 MCP tools, no paywall.",
    "prefix": "interviews_interviews_star_story_bank_index",
    "entity": "star story bank item",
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
            "id": "interviews_interviews_star_story_bank_index-records-1",
            "name": "Records primary",
            "category": "records",
            "tags": [
                "interviews",
                "interviews",
                "star"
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
            "id": "interviews_interviews_star_story_bank_index-tags-2",
            "name": "Tags primary",
            "category": "tags",
            "tags": [
                "interviews",
                "interviews",
                "star"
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
            "id": "interviews_interviews_star_story_bank_index-history-3",
            "name": "History primary",
            "category": "history",
            "tags": [
                "interviews",
                "interviews",
                "star"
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
            "id": "interviews_interviews_star_story_bank_index-exports-4",
            "name": "Exports primary",
            "category": "exports",
            "tags": [
                "interviews",
                "interviews",
                "star"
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
            "id": "interviews_interviews_star_story_bank_index-records-5",
            "name": "Records backup",
            "category": "records",
            "tags": [
                "interviews",
                "interviews",
                "star"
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
            "id": "interviews_interviews_star_story_bank_index-tags-6",
            "name": "Tags backup",
            "category": "tags",
            "tags": [
                "interviews",
                "interviews",
                "star"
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
            "id": "interviews_interviews_star_story_bank_index-history-7",
            "name": "History backup",
            "category": "history",
            "tags": [
                "interviews",
                "interviews",
                "star"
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
            "id": "interviews_interviews_star_story_bank_index-exports-8",
            "name": "Exports backup",
            "category": "exports",
            "tags": [
                "interviews",
                "interviews",
                "star"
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
