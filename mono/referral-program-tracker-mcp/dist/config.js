export const config = {
    "name": "referral-program-tracker-mcp",
    "title": "referral program tracker Tracker",
    "description": "Real local JSON analysis of referral program tracker in the Marketing & Sales lane. 25 MCP tools, no paywall.",
    "prefix": "mkt_referral_program_tracker",
    "entity": "referral program tracker item",
    "categories": [
        {
            "id": "mkt",
            "label": "mkt",
            "baseline": 2
        },
        {
            "id": "tracker",
            "label": "tracker",
            "baseline": 2
        },
        {
            "id": "referral-program",
            "label": "referral-program",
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
                "mkt"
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
            "id": "mkt_referral_program_tracker-mkt-1",
            "name": "mkt primary",
            "category": "mkt",
            "tags": [
                "marketing-sales",
                "referral",
                "program"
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
            "id": "mkt_referral_program_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "marketing-sales",
                "referral",
                "program"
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
            "id": "mkt_referral_program_tracker-referral-program-3",
            "name": "referral-program primary",
            "category": "referral-program",
            "tags": [
                "marketing-sales",
                "referral",
                "program"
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
            "id": "mkt_referral_program_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "marketing-sales",
                "referral",
                "program"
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
            "id": "mkt_referral_program_tracker-mkt-5",
            "name": "mkt backup",
            "category": "mkt",
            "tags": [
                "marketing-sales",
                "referral",
                "program"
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
            "id": "mkt_referral_program_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "marketing-sales",
                "referral",
                "program"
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
            "id": "mkt_referral_program_tracker-referral-program-7",
            "name": "referral-program backup",
            "category": "referral-program",
            "tags": [
                "marketing-sales",
                "referral",
                "program"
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
            "id": "mkt_referral_program_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "marketing-sales",
                "referral",
                "program"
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
