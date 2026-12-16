export const config = {
    "name": "locksmith-guide-mcp",
    "title": "locksmith guide Guide",
    "description": "Real local JSON analysis of locksmith guide in the Home Services & Moving lane. 25 MCP tools, no paywall.",
    "prefix": "homeservices_locksmith_guide",
    "entity": "locksmith guide item",
    "categories": [
        {
            "id": "homeservices",
            "label": "homeservices",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "locksmith",
            "label": "locksmith",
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
                "homeservices"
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
            "id": "homeservices_locksmith_guide-homeservices-1",
            "name": "homeservices primary",
            "category": "homeservices",
            "tags": [
                "home-services-moving",
                "locksmith",
                "guide"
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
            "id": "homeservices_locksmith_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "home-services-moving",
                "locksmith",
                "guide"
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
            "id": "homeservices_locksmith_guide-locksmith-3",
            "name": "locksmith primary",
            "category": "locksmith",
            "tags": [
                "home-services-moving",
                "locksmith",
                "guide"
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
            "id": "homeservices_locksmith_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "home-services-moving",
                "locksmith",
                "guide"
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
            "id": "homeservices_locksmith_guide-homeservices-5",
            "name": "homeservices backup",
            "category": "homeservices",
            "tags": [
                "home-services-moving",
                "locksmith",
                "guide"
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
            "id": "homeservices_locksmith_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "home-services-moving",
                "locksmith",
                "guide"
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
            "id": "homeservices_locksmith_guide-locksmith-7",
            "name": "locksmith backup",
            "category": "locksmith",
            "tags": [
                "home-services-moving",
                "locksmith",
                "guide"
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
            "id": "homeservices_locksmith_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "home-services-moving",
                "locksmith",
                "guide"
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
