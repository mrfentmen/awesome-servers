export const config = {
    "name": "visa-track-tracker-mcp",
    "title": "visa track tracker Tracker",
    "description": "Real local JSON analysis of visa track tracker in the Immigration & Documents lane. 25 MCP tools, no paywall.",
    "prefix": "imm_visa_track_tracker",
    "entity": "visa track tracker item",
    "categories": [
        {
            "id": "imm",
            "label": "imm",
            "baseline": 2
        },
        {
            "id": "tracker",
            "label": "tracker",
            "baseline": 2
        },
        {
            "id": "visa-track",
            "label": "visa-track",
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
                "imm"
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
            "id": "imm_visa_track_tracker-imm-1",
            "name": "imm primary",
            "category": "imm",
            "tags": [
                "immigration-documents",
                "visa",
                "track"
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
            "id": "imm_visa_track_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "immigration-documents",
                "visa",
                "track"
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
            "id": "imm_visa_track_tracker-visa-track-3",
            "name": "visa-track primary",
            "category": "visa-track",
            "tags": [
                "immigration-documents",
                "visa",
                "track"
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
            "id": "imm_visa_track_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "immigration-documents",
                "visa",
                "track"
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
            "id": "imm_visa_track_tracker-imm-5",
            "name": "imm backup",
            "category": "imm",
            "tags": [
                "immigration-documents",
                "visa",
                "track"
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
            "id": "imm_visa_track_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "immigration-documents",
                "visa",
                "track"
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
            "id": "imm_visa_track_tracker-visa-track-7",
            "name": "visa-track backup",
            "category": "visa-track",
            "tags": [
                "immigration-documents",
                "visa",
                "track"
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
            "id": "imm_visa_track_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "immigration-documents",
                "visa",
                "track"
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
