export const config = {
    "name": "concert-setup-compare-mcp",
    "title": "concert setup compare Compare",
    "description": "Real local JSON analysis of concert setup compare in the Music & Audio lane. 25 MCP tools, no paywall.",
    "prefix": "music_concert_setup_compare",
    "entity": "concert setup compare item",
    "categories": [
        {
            "id": "music",
            "label": "music",
            "baseline": 2
        },
        {
            "id": "compare",
            "label": "compare",
            "baseline": 2
        },
        {
            "id": "concert-setup",
            "label": "concert-setup",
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
            "id": "music_concert_setup_compare-music-1",
            "name": "music primary",
            "category": "music",
            "tags": [
                "music-audio",
                "concert",
                "setup"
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
            "id": "music_concert_setup_compare-compare-2",
            "name": "compare primary",
            "category": "compare",
            "tags": [
                "music-audio",
                "concert",
                "setup"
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
            "id": "music_concert_setup_compare-concert-setup-3",
            "name": "concert-setup primary",
            "category": "concert-setup",
            "tags": [
                "music-audio",
                "concert",
                "setup"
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
            "id": "music_concert_setup_compare-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "music-audio",
                "concert",
                "setup"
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
            "id": "music_concert_setup_compare-music-5",
            "name": "music backup",
            "category": "music",
            "tags": [
                "music-audio",
                "concert",
                "setup"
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
            "id": "music_concert_setup_compare-compare-6",
            "name": "compare backup",
            "category": "compare",
            "tags": [
                "music-audio",
                "concert",
                "setup"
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
            "id": "music_concert_setup_compare-concert-setup-7",
            "name": "concert-setup backup",
            "category": "concert-setup",
            "tags": [
                "music-audio",
                "concert",
                "setup"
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
            "id": "music_concert_setup_compare-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "music-audio",
                "concert",
                "setup"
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
