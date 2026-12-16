export const config = {
    "name": "volunteering-mentor-match-intake-match-mcp",
    "title": "Mentor Match Intake Matcher",
    "description": "Real local JSON analysis of mentor match intake in the Volunteering lane. 25 MCP tools, no paywall.",
    "prefix": "volunteering_volunteering_mentor_match_intake_match",
    "entity": "mentor match intake item",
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
            "id": "volunteering_volunteering_mentor_match_intake_match-criteria-1",
            "name": "Criteria primary",
            "category": "criteria",
            "tags": [
                "volunteering",
                "volunteering",
                "mentor"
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
            "id": "volunteering_volunteering_mentor_match_intake_match-candidates-2",
            "name": "Candidates primary",
            "category": "candidates",
            "tags": [
                "volunteering",
                "volunteering",
                "mentor"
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
            "id": "volunteering_volunteering_mentor_match_intake_match-scores-3",
            "name": "Scores primary",
            "category": "scores",
            "tags": [
                "volunteering",
                "volunteering",
                "mentor"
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
            "id": "volunteering_volunteering_mentor_match_intake_match-shortlist-4",
            "name": "Shortlist primary",
            "category": "shortlist",
            "tags": [
                "volunteering",
                "volunteering",
                "mentor"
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
            "id": "volunteering_volunteering_mentor_match_intake_match-criteria-5",
            "name": "Criteria backup",
            "category": "criteria",
            "tags": [
                "volunteering",
                "volunteering",
                "mentor"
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
            "id": "volunteering_volunteering_mentor_match_intake_match-candidates-6",
            "name": "Candidates backup",
            "category": "candidates",
            "tags": [
                "volunteering",
                "volunteering",
                "mentor"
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
            "id": "volunteering_volunteering_mentor_match_intake_match-scores-7",
            "name": "Scores backup",
            "category": "scores",
            "tags": [
                "volunteering",
                "volunteering",
                "mentor"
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
            "id": "volunteering_volunteering_mentor_match_intake_match-shortlist-8",
            "name": "Shortlist backup",
            "category": "shortlist",
            "tags": [
                "volunteering",
                "volunteering",
                "mentor"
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
