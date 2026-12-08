export const config = {
    "name": "newborns-sleep-shift-schedule-index-mcp",
    "title": "Sleep Shift Schedule Archive",
    "description": "Real local JSON analysis of sleep shift schedule in the Newborns lane. 25 MCP tools, no paywall.",
    "prefix": "newborns_newborns_sleep_shift_schedule_index",
    "entity": "sleep shift schedule item",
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
            "id": "newborns_newborns_sleep_shift_schedule_index-records-1",
            "name": "Records primary",
            "category": "records",
            "tags": [
                "newborns",
                "newborns",
                "sleep"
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
            "id": "newborns_newborns_sleep_shift_schedule_index-tags-2",
            "name": "Tags primary",
            "category": "tags",
            "tags": [
                "newborns",
                "newborns",
                "sleep"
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
            "id": "newborns_newborns_sleep_shift_schedule_index-history-3",
            "name": "History primary",
            "category": "history",
            "tags": [
                "newborns",
                "newborns",
                "sleep"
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
            "id": "newborns_newborns_sleep_shift_schedule_index-exports-4",
            "name": "Exports primary",
            "category": "exports",
            "tags": [
                "newborns",
                "newborns",
                "sleep"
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
            "id": "newborns_newborns_sleep_shift_schedule_index-records-5",
            "name": "Records backup",
            "category": "records",
            "tags": [
                "newborns",
                "newborns",
                "sleep"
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
            "id": "newborns_newborns_sleep_shift_schedule_index-tags-6",
            "name": "Tags backup",
            "category": "tags",
            "tags": [
                "newborns",
                "newborns",
                "sleep"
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
            "id": "newborns_newborns_sleep_shift_schedule_index-history-7",
            "name": "History backup",
            "category": "history",
            "tags": [
                "newborns",
                "newborns",
                "sleep"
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
            "id": "newborns_newborns_sleep_shift_schedule_index-exports-8",
            "name": "Exports backup",
            "category": "exports",
            "tags": [
                "newborns",
                "newborns",
                "sleep"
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
