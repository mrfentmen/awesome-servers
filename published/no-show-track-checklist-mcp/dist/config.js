export const config = {
    "name": "no-show-track-checklist-mcp",
    "title": "no show track checklist Checklist",
    "description": "Real local JSON analysis of no show track checklist in the Beauty & Body lane. 25 MCP tools, no paywall.",
    "prefix": "beauty_no_show_track_checklist",
    "entity": "no show track checklist item",
    "categories": [
        {
            "id": "beauty",
            "label": "beauty",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "no-show-track",
            "label": "no-show-track",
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
                "beauty"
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
            "id": "beauty_no_show_track_checklist-beauty-1",
            "name": "beauty primary",
            "category": "beauty",
            "tags": [
                "beauty-body",
                "no",
                "show"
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
            "id": "beauty_no_show_track_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "beauty-body",
                "no",
                "show"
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
            "id": "beauty_no_show_track_checklist-no-show-track-3",
            "name": "no-show-track primary",
            "category": "no-show-track",
            "tags": [
                "beauty-body",
                "no",
                "show"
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
            "id": "beauty_no_show_track_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "beauty-body",
                "no",
                "show"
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
            "id": "beauty_no_show_track_checklist-beauty-5",
            "name": "beauty backup",
            "category": "beauty",
            "tags": [
                "beauty-body",
                "no",
                "show"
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
            "id": "beauty_no_show_track_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "beauty-body",
                "no",
                "show"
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
            "id": "beauty_no_show_track_checklist-no-show-track-7",
            "name": "no-show-track backup",
            "category": "no-show-track",
            "tags": [
                "beauty-body",
                "no",
                "show"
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
            "id": "beauty_no_show_track_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "beauty-body",
                "no",
                "show"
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
