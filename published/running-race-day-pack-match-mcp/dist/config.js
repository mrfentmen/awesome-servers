export const config = {
    "name": "running-race-day-pack-match-mcp",
    "title": "Race Day Pack Matcher",
    "description": "Real local JSON analysis of race day pack in the Running lane. 25 MCP tools, no paywall.",
    "prefix": "running_running_race_day_pack_match",
    "entity": "race day pack item",
    "categories": [
        {
            "id": "criteria",
            "label": "Criteria",
            "baseline": 2
        },
        {
            "id": "candidates",
            "label": "Candidates",
            "baseline": 2
        },
        {
            "id": "scores",
            "label": "Scores",
            "baseline": 2
        },
        {
            "id": "shortlist",
            "label": "Shortlist",
            "baseline": 2
        }
    ],
    "metric": {
        "id": "clearance_risk",
        "label": "Claim risk",
        "unit": "score",
        "target": 0,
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
                "criteria"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "shortlist"
            ]
        }
    ],
    "sample": [
        {
            "id": "running_running_race_day_pack_match-criteria-1",
            "name": "Criteria primary",
            "category": "criteria",
            "tags": [
                "running",
                "running",
                "race"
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
            "id": "running_running_race_day_pack_match-candidates-2",
            "name": "Candidates primary",
            "category": "candidates",
            "tags": [
                "running",
                "running",
                "race"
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
            "id": "running_running_race_day_pack_match-scores-3",
            "name": "Scores primary",
            "category": "scores",
            "tags": [
                "running",
                "running",
                "race"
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
            "id": "running_running_race_day_pack_match-shortlist-4",
            "name": "Shortlist primary",
            "category": "shortlist",
            "tags": [
                "running",
                "running",
                "race"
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
            "id": "running_running_race_day_pack_match-criteria-5",
            "name": "Criteria backup",
            "category": "criteria",
            "tags": [
                "running",
                "running",
                "race"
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
            "id": "running_running_race_day_pack_match-candidates-6",
            "name": "Candidates backup",
            "category": "candidates",
            "tags": [
                "running",
                "running",
                "race"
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
            "id": "running_running_race_day_pack_match-scores-7",
            "name": "Scores backup",
            "category": "scores",
            "tags": [
                "running",
                "running",
                "race"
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
            "id": "running_running_race_day_pack_match-shortlist-8",
            "name": "Shortlist backup",
            "category": "shortlist",
            "tags": [
                "running",
                "running",
                "race"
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
