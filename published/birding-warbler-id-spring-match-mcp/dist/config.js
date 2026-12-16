export const config = {
    "name": "birding-warbler-id-spring-match-mcp",
    "title": "Warbler ID Spring Matcher",
    "description": "Real local JSON analysis of warbler id spring in the Birding lane. 25 MCP tools, no paywall.",
    "prefix": "birding_birding_warbler_id_spring_match",
    "entity": "warbler id spring item",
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
            "id": "birding_birding_warbler_id_spring_match-criteria-1",
            "name": "Criteria primary",
            "category": "criteria",
            "tags": [
                "birding",
                "birding",
                "warbler"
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
            "id": "birding_birding_warbler_id_spring_match-candidates-2",
            "name": "Candidates primary",
            "category": "candidates",
            "tags": [
                "birding",
                "birding",
                "warbler"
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
            "id": "birding_birding_warbler_id_spring_match-scores-3",
            "name": "Scores primary",
            "category": "scores",
            "tags": [
                "birding",
                "birding",
                "warbler"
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
            "id": "birding_birding_warbler_id_spring_match-shortlist-4",
            "name": "Shortlist primary",
            "category": "shortlist",
            "tags": [
                "birding",
                "birding",
                "warbler"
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
            "id": "birding_birding_warbler_id_spring_match-criteria-5",
            "name": "Criteria backup",
            "category": "criteria",
            "tags": [
                "birding",
                "birding",
                "warbler"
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
            "id": "birding_birding_warbler_id_spring_match-candidates-6",
            "name": "Candidates backup",
            "category": "candidates",
            "tags": [
                "birding",
                "birding",
                "warbler"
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
            "id": "birding_birding_warbler_id_spring_match-scores-7",
            "name": "Scores backup",
            "category": "scores",
            "tags": [
                "birding",
                "birding",
                "warbler"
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
            "id": "birding_birding_warbler_id_spring_match-shortlist-8",
            "name": "Shortlist backup",
            "category": "shortlist",
            "tags": [
                "birding",
                "birding",
                "warbler"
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
