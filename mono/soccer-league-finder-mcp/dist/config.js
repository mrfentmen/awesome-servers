export const config = {
    "name": "soccer-league-finder-mcp",
    "title": "Soccer League Finder Planner",
    "description": "Real local JSON analysis of soccer league finder in the Soccer League lane. 25 MCP tools, no paywall.",
    "prefix": "soccer_league_soccer_league_finder",
    "entity": "soccer league finder item",
    "categories": [
        {
            "id": "coverage",
            "label": "Coverage",
            "baseline": 2
        },
        {
            "id": "gaps",
            "label": "Gaps",
            "baseline": 2
        },
        {
            "id": "costs",
            "label": "Costs",
            "baseline": 2
        },
        {
            "id": "deadlines",
            "label": "Deadlines",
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
                "coverage"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "deadlines"
            ]
        }
    ],
    "sample": [
        {
            "id": "soccer_league_soccer_league_finder-coverage-1",
            "name": "Coverage primary",
            "category": "coverage",
            "tags": [
                "soccer-league",
                "soccer",
                "league"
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
            "id": "soccer_league_soccer_league_finder-gaps-2",
            "name": "Gaps primary",
            "category": "gaps",
            "tags": [
                "soccer-league",
                "soccer",
                "league"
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
            "id": "soccer_league_soccer_league_finder-costs-3",
            "name": "Costs primary",
            "category": "costs",
            "tags": [
                "soccer-league",
                "soccer",
                "league"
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
            "id": "soccer_league_soccer_league_finder-deadlines-4",
            "name": "Deadlines primary",
            "category": "deadlines",
            "tags": [
                "soccer-league",
                "soccer",
                "league"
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
            "id": "soccer_league_soccer_league_finder-coverage-5",
            "name": "Coverage backup",
            "category": "coverage",
            "tags": [
                "soccer-league",
                "soccer",
                "league"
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
            "id": "soccer_league_soccer_league_finder-gaps-6",
            "name": "Gaps backup",
            "category": "gaps",
            "tags": [
                "soccer-league",
                "soccer",
                "league"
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
            "id": "soccer_league_soccer_league_finder-costs-7",
            "name": "Costs backup",
            "category": "costs",
            "tags": [
                "soccer-league",
                "soccer",
                "league"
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
            "id": "soccer_league_soccer_league_finder-deadlines-8",
            "name": "Deadlines backup",
            "category": "deadlines",
            "tags": [
                "soccer-league",
                "soccer",
                "league"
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
