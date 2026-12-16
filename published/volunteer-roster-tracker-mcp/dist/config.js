export const config = {
    "name": "volunteer-roster-tracker-mcp",
    "title": "volunteer roster tracker Tracker",
    "description": "Real local JSON analysis of volunteer roster tracker in the Faith & Community Ops lane. 25 MCP tools, no paywall.",
    "prefix": "faith_volunteer_roster_tracker",
    "entity": "volunteer roster tracker item",
    "categories": [
        {
            "id": "faith",
            "label": "faith",
            "baseline": 2
        },
        {
            "id": "tracker",
            "label": "tracker",
            "baseline": 2
        },
        {
            "id": "volunteer-roster",
            "label": "volunteer-roster",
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
                "faith"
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
            "id": "faith_volunteer_roster_tracker-faith-1",
            "name": "faith primary",
            "category": "faith",
            "tags": [
                "faith-community-ops",
                "volunteer",
                "roster"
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
            "id": "faith_volunteer_roster_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "faith-community-ops",
                "volunteer",
                "roster"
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
            "id": "faith_volunteer_roster_tracker-volunteer-roster-3",
            "name": "volunteer-roster primary",
            "category": "volunteer-roster",
            "tags": [
                "faith-community-ops",
                "volunteer",
                "roster"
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
            "id": "faith_volunteer_roster_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "faith-community-ops",
                "volunteer",
                "roster"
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
            "id": "faith_volunteer_roster_tracker-faith-5",
            "name": "faith backup",
            "category": "faith",
            "tags": [
                "faith-community-ops",
                "volunteer",
                "roster"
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
            "id": "faith_volunteer_roster_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "faith-community-ops",
                "volunteer",
                "roster"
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
            "id": "faith_volunteer_roster_tracker-volunteer-roster-7",
            "name": "volunteer-roster backup",
            "category": "volunteer-roster",
            "tags": [
                "faith-community-ops",
                "volunteer",
                "roster"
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
            "id": "faith_volunteer_roster_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "faith-community-ops",
                "volunteer",
                "roster"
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
