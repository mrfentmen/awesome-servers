export const config = {
    "name": "nail-service-audit-mcp",
    "title": "nail service audit Audit",
    "description": "Real local JSON analysis of nail service audit in the Beauty & Body lane. 25 MCP tools, no paywall.",
    "prefix": "beauty_nail_service_audit",
    "entity": "nail service audit item",
    "categories": [
        {
            "id": "beauty",
            "label": "beauty",
            "baseline": 2
        },
        {
            "id": "audit",
            "label": "audit",
            "baseline": 2
        },
        {
            "id": "nail-service",
            "label": "nail-service",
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
            "id": "beauty_nail_service_audit-beauty-1",
            "name": "beauty primary",
            "category": "beauty",
            "tags": [
                "beauty-body",
                "nail",
                "service"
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
            "id": "beauty_nail_service_audit-audit-2",
            "name": "audit primary",
            "category": "audit",
            "tags": [
                "beauty-body",
                "nail",
                "service"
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
            "id": "beauty_nail_service_audit-nail-service-3",
            "name": "nail-service primary",
            "category": "nail-service",
            "tags": [
                "beauty-body",
                "nail",
                "service"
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
            "id": "beauty_nail_service_audit-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "beauty-body",
                "nail",
                "service"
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
            "id": "beauty_nail_service_audit-beauty-5",
            "name": "beauty backup",
            "category": "beauty",
            "tags": [
                "beauty-body",
                "nail",
                "service"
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
            "id": "beauty_nail_service_audit-audit-6",
            "name": "audit backup",
            "category": "audit",
            "tags": [
                "beauty-body",
                "nail",
                "service"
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
            "id": "beauty_nail_service_audit-nail-service-7",
            "name": "nail-service backup",
            "category": "nail-service",
            "tags": [
                "beauty-body",
                "nail",
                "service"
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
            "id": "beauty_nail_service_audit-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "beauty-body",
                "nail",
                "service"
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
