export const config = {
    "name": "vaccine-finder-compare-mcp",
    "title": "vaccine-finder compare Compare",
    "description": "Real local JSON analysis of vaccine-finder compare in the Health & Wellness lane. 25 MCP tools, no paywall.",
    "prefix": "health_vaccine_finder_compare",
    "entity": "vaccine-finder compare item",
    "categories": [
        {
            "id": "health",
            "label": "health",
            "baseline": 2
        },
        {
            "id": "compare",
            "label": "compare",
            "baseline": 2
        },
        {
            "id": "vaccine-finder",
            "label": "vaccine-finder",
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
                "health"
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
            "id": "health_vaccine_finder_compare-health-1",
            "name": "health primary",
            "category": "health",
            "tags": [
                "health-wellness",
                "vaccine",
                "finder"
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
            "id": "health_vaccine_finder_compare-compare-2",
            "name": "compare primary",
            "category": "compare",
            "tags": [
                "health-wellness",
                "vaccine",
                "finder"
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
            "id": "health_vaccine_finder_compare-vaccine-finder-3",
            "name": "vaccine-finder primary",
            "category": "vaccine-finder",
            "tags": [
                "health-wellness",
                "vaccine",
                "finder"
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
            "id": "health_vaccine_finder_compare-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "health-wellness",
                "vaccine",
                "finder"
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
            "id": "health_vaccine_finder_compare-health-5",
            "name": "health backup",
            "category": "health",
            "tags": [
                "health-wellness",
                "vaccine",
                "finder"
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
            "id": "health_vaccine_finder_compare-compare-6",
            "name": "compare backup",
            "category": "compare",
            "tags": [
                "health-wellness",
                "vaccine",
                "finder"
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
            "id": "health_vaccine_finder_compare-vaccine-finder-7",
            "name": "vaccine-finder backup",
            "category": "vaccine-finder",
            "tags": [
                "health-wellness",
                "vaccine",
                "finder"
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
            "id": "health_vaccine_finder_compare-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "health-wellness",
                "vaccine",
                "finder"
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
