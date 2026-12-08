export const config = {
    "name": "youtube-plan-tracker-mcp",
    "title": "youtube plan tracker Tracker",
    "description": "Real local JSON analysis of youtube plan tracker in the Video & Creator lane. 25 MCP tools, no paywall.",
    "prefix": "video_youtube_plan_tracker",
    "entity": "youtube plan tracker item",
    "categories": [
        {
            "id": "video",
            "label": "video",
            "baseline": 2
        },
        {
            "id": "tracker",
            "label": "tracker",
            "baseline": 2
        },
        {
            "id": "youtube-plan",
            "label": "youtube-plan",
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
            "id": "video_youtube_plan_tracker-video-1",
            "name": "video primary",
            "category": "video",
            "tags": [
                "video-creator",
                "youtube",
                "plan"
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
            "id": "video_youtube_plan_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "video-creator",
                "youtube",
                "plan"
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
            "id": "video_youtube_plan_tracker-youtube-plan-3",
            "name": "youtube-plan primary",
            "category": "youtube-plan",
            "tags": [
                "video-creator",
                "youtube",
                "plan"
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
            "id": "video_youtube_plan_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "video-creator",
                "youtube",
                "plan"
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
            "id": "video_youtube_plan_tracker-video-5",
            "name": "video backup",
            "category": "video",
            "tags": [
                "video-creator",
                "youtube",
                "plan"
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
            "id": "video_youtube_plan_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "video-creator",
                "youtube",
                "plan"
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
            "id": "video_youtube_plan_tracker-youtube-plan-7",
            "name": "youtube-plan backup",
            "category": "youtube-plan",
            "tags": [
                "video-creator",
                "youtube",
                "plan"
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
            "id": "video_youtube_plan_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "video-creator",
                "youtube",
                "plan"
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
