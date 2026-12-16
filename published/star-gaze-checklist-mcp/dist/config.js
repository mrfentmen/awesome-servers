export const config = {
    "name": "star-gaze-checklist-mcp",
    "title": "star gaze checklist Checklist",
    "description": "Real local JSON analysis of star gaze checklist in the Science & Lab lane. 25 MCP tools, no paywall.",
    "prefix": "sci_star_gaze_checklist",
    "entity": "star gaze checklist item",
    "categories": [
        {
            "id": "sci",
            "label": "sci",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "star-gaze",
            "label": "star-gaze",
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
                "sci"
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
            "id": "sci_star_gaze_checklist-sci-1",
            "name": "sci primary",
            "category": "sci",
            "tags": [
                "science-lab",
                "star",
                "gaze"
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
            "id": "sci_star_gaze_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "science-lab",
                "star",
                "gaze"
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
            "id": "sci_star_gaze_checklist-star-gaze-3",
            "name": "star-gaze primary",
            "category": "star-gaze",
            "tags": [
                "science-lab",
                "star",
                "gaze"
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
            "id": "sci_star_gaze_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "science-lab",
                "star",
                "gaze"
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
            "id": "sci_star_gaze_checklist-sci-5",
            "name": "sci backup",
            "category": "sci",
            "tags": [
                "science-lab",
                "star",
                "gaze"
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
            "id": "sci_star_gaze_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "science-lab",
                "star",
                "gaze"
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
            "id": "sci_star_gaze_checklist-star-gaze-7",
            "name": "star-gaze backup",
            "category": "star-gaze",
            "tags": [
                "science-lab",
                "star",
                "gaze"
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
            "id": "sci_star_gaze_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "science-lab",
                "star",
                "gaze"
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
