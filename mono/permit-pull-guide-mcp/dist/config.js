export const config = {
    "name": "permit-pull-guide-mcp",
    "title": "permit pull guide Guide",
    "description": "Real local JSON analysis of permit pull guide in the Build & Factory lane. 25 MCP tools, no paywall.",
    "prefix": "build_permit_pull_guide",
    "entity": "permit pull guide item",
    "categories": [
        {
            "id": "build",
            "label": "build",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "permit-pull",
            "label": "permit-pull",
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
                "build"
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
            "id": "build_permit_pull_guide-build-1",
            "name": "build primary",
            "category": "build",
            "tags": [
                "build-factory",
                "permit",
                "pull"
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
            "id": "build_permit_pull_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "build-factory",
                "permit",
                "pull"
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
            "id": "build_permit_pull_guide-permit-pull-3",
            "name": "permit-pull primary",
            "category": "permit-pull",
            "tags": [
                "build-factory",
                "permit",
                "pull"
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
            "id": "build_permit_pull_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "build-factory",
                "permit",
                "pull"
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
            "id": "build_permit_pull_guide-build-5",
            "name": "build backup",
            "category": "build",
            "tags": [
                "build-factory",
                "permit",
                "pull"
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
            "id": "build_permit_pull_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "build-factory",
                "permit",
                "pull"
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
            "id": "build_permit_pull_guide-permit-pull-7",
            "name": "permit-pull backup",
            "category": "permit-pull",
            "tags": [
                "build-factory",
                "permit",
                "pull"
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
            "id": "build_permit_pull_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "build-factory",
                "permit",
                "pull"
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
