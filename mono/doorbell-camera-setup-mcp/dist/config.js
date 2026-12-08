export const config = {
    "name": "doorbell-camera-setup-mcp",
    "title": "Doorbell Camera Setup Simulator",
    "description": "Real local JSON analysis of doorbell camera setup in the Doorbell Camera lane. 25 MCP tools, no paywall.",
    "prefix": "doorbell_camera_doorbell_camera_setup",
    "entity": "doorbell camera setup item",
    "categories": [
        {
            "id": "coverage",
            "label": "Coverage",
            "baseline": 2
        },
        {
            "id": "gaps",
            "label": "Gaps",
            "baseline": 2
        },
        {
            "id": "costs",
            "label": "Costs",
            "baseline": 2
        },
        {
            "id": "deadlines",
            "label": "Deadlines",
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
                "coverage"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "deadlines"
            ]
        }
    ],
    "sample": [
        {
            "id": "doorbell_camera_doorbell_camera_setup-coverage-1",
            "name": "Coverage primary",
            "category": "coverage",
            "tags": [
                "doorbell-camera",
                "doorbell",
                "camera"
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
            "id": "doorbell_camera_doorbell_camera_setup-gaps-2",
            "name": "Gaps primary",
            "category": "gaps",
            "tags": [
                "doorbell-camera",
                "doorbell",
                "camera"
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
            "id": "doorbell_camera_doorbell_camera_setup-costs-3",
            "name": "Costs primary",
            "category": "costs",
            "tags": [
                "doorbell-camera",
                "doorbell",
                "camera"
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
            "id": "doorbell_camera_doorbell_camera_setup-deadlines-4",
            "name": "Deadlines primary",
            "category": "deadlines",
            "tags": [
                "doorbell-camera",
                "doorbell",
                "camera"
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
            "id": "doorbell_camera_doorbell_camera_setup-coverage-5",
            "name": "Coverage backup",
            "category": "coverage",
            "tags": [
                "doorbell-camera",
                "doorbell",
                "camera"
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
            "id": "doorbell_camera_doorbell_camera_setup-gaps-6",
            "name": "Gaps backup",
            "category": "gaps",
            "tags": [
                "doorbell-camera",
                "doorbell",
                "camera"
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
            "id": "doorbell_camera_doorbell_camera_setup-costs-7",
            "name": "Costs backup",
            "category": "costs",
            "tags": [
                "doorbell-camera",
                "doorbell",
                "camera"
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
            "id": "doorbell_camera_doorbell_camera_setup-deadlines-8",
            "name": "Deadlines backup",
            "category": "deadlines",
            "tags": [
                "doorbell-camera",
                "doorbell",
                "camera"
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
