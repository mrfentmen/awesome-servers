export const config = {
    "name": "building-permit-audit-mcp",
    "title": "building permit audit Audit",
    "description": "Real local JSON analysis of building permit audit in the Local Government lane. 25 MCP tools, no paywall.",
    "prefix": "civic_building_permit_audit",
    "entity": "building permit audit item",
    "categories": [
        {
            "id": "civic",
            "label": "civic",
            "baseline": 2
        },
        {
            "id": "audit",
            "label": "audit",
            "baseline": 2
        },
        {
            "id": "building-permit",
            "label": "building-permit",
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
                "civic"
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
            "id": "civic_building_permit_audit-civic-1",
            "name": "civic primary",
            "category": "civic",
            "tags": [
                "local-government",
                "building",
                "permit"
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
            "id": "civic_building_permit_audit-audit-2",
            "name": "audit primary",
            "category": "audit",
            "tags": [
                "local-government",
                "building",
                "permit"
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
            "id": "civic_building_permit_audit-building-permit-3",
            "name": "building-permit primary",
            "category": "building-permit",
            "tags": [
                "local-government",
                "building",
                "permit"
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
            "id": "civic_building_permit_audit-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "local-government",
                "building",
                "permit"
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
            "id": "civic_building_permit_audit-civic-5",
            "name": "civic backup",
            "category": "civic",
            "tags": [
                "local-government",
                "building",
                "permit"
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
            "id": "civic_building_permit_audit-audit-6",
            "name": "audit backup",
            "category": "audit",
            "tags": [
                "local-government",
                "building",
                "permit"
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
            "id": "civic_building_permit_audit-building-permit-7",
            "name": "building-permit backup",
            "category": "building-permit",
            "tags": [
                "local-government",
                "building",
                "permit"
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
            "id": "civic_building_permit_audit-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "local-government",
                "building",
                "permit"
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
