export const config = {
    "name": "drum-loop-checklist-mcp",
    "title": "drum loop checklist Checklist",
    "description": "Real local JSON analysis of drum loop checklist in the Music & Audio lane. 25 MCP tools, no paywall.",
    "prefix": "music_drum_loop_checklist",
    "entity": "drum loop checklist item",
    "categories": [
        {
            "id": "music",
            "label": "music",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "drum-loop",
            "label": "drum-loop",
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
                "music"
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
            "id": "music_drum_loop_checklist-music-1",
            "name": "music primary",
            "category": "music",
            "tags": [
                "music-audio",
                "drum",
                "loop"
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
            "id": "music_drum_loop_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "music-audio",
                "drum",
                "loop"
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
            "id": "music_drum_loop_checklist-drum-loop-3",
            "name": "drum-loop primary",
            "category": "drum-loop",
            "tags": [
                "music-audio",
                "drum",
                "loop"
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
            "id": "music_drum_loop_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "music-audio",
                "drum",
                "loop"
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
            "id": "music_drum_loop_checklist-music-5",
            "name": "music backup",
            "category": "music",
            "tags": [
                "music-audio",
                "drum",
                "loop"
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
            "id": "music_drum_loop_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "music-audio",
                "drum",
                "loop"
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
            "id": "music_drum_loop_checklist-drum-loop-7",
            "name": "drum-loop backup",
            "category": "drum-loop",
            "tags": [
                "music-audio",
                "drum",
                "loop"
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
            "id": "music_drum_loop_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "music-audio",
                "drum",
                "loop"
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
