export const config = {
    "name": "audience-grow-guide-mcp",
    "title": "audience grow guide Guide",
    "description": "Real local JSON analysis of audience grow guide in the Video & Creator lane. 25 MCP tools, no paywall.",
    "prefix": "video_audience_grow_guide",
    "entity": "audience grow guide item",
    "categories": [
        {
            "id": "video",
            "label": "video",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "audience-grow",
            "label": "audience-grow",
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
                "video"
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
            "id": "video_audience_grow_guide-video-1",
            "name": "video primary",
            "category": "video",
            "tags": [
                "video-creator",
                "audience",
                "grow"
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
            "id": "video_audience_grow_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "video-creator",
                "audience",
                "grow"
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
            "id": "video_audience_grow_guide-audience-grow-3",
            "name": "audience-grow primary",
            "category": "audience-grow",
            "tags": [
                "video-creator",
                "audience",
                "grow"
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
            "id": "video_audience_grow_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "video-creator",
                "audience",
                "grow"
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
            "id": "video_audience_grow_guide-video-5",
            "name": "video backup",
            "category": "video",
            "tags": [
                "video-creator",
                "audience",
                "grow"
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
            "id": "video_audience_grow_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "video-creator",
                "audience",
                "grow"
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
            "id": "video_audience_grow_guide-audience-grow-7",
            "name": "audience-grow backup",
            "category": "audience-grow",
            "tags": [
                "video-creator",
                "audience",
                "grow"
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
            "id": "video_audience_grow_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "video-creator",
                "audience",
                "grow"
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
