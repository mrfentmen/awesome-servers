export const config = {
    "name": "hunting-license-audit-mcp",
    "title": "hunting license audit Audit",
    "description": "Real local JSON analysis of hunting license audit in the Fishing Hunting Camping lane. 25 MCP tools, no paywall.",
    "prefix": "outdoors_hunting_license_audit",
    "entity": "hunting license audit item",
    "categories": [
        {
            "id": "outdoors",
            "label": "outdoors",
            "baseline": 2
        },
        {
            "id": "audit",
            "label": "audit",
            "baseline": 2
        },
        {
            "id": "hunting-license",
            "label": "hunting-license",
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
                "outdoors"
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
            "id": "outdoors_hunting_license_audit-outdoors-1",
            "name": "outdoors primary",
            "category": "outdoors",
            "tags": [
                "fishing-hunting-camping",
                "hunting",
                "license"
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
            "id": "outdoors_hunting_license_audit-audit-2",
            "name": "audit primary",
            "category": "audit",
            "tags": [
                "fishing-hunting-camping",
                "hunting",
                "license"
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
            "id": "outdoors_hunting_license_audit-hunting-license-3",
            "name": "hunting-license primary",
            "category": "hunting-license",
            "tags": [
                "fishing-hunting-camping",
                "hunting",
                "license"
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
            "id": "outdoors_hunting_license_audit-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "fishing-hunting-camping",
                "hunting",
                "license"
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
            "id": "outdoors_hunting_license_audit-outdoors-5",
            "name": "outdoors backup",
            "category": "outdoors",
            "tags": [
                "fishing-hunting-camping",
                "hunting",
                "license"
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
            "id": "outdoors_hunting_license_audit-audit-6",
            "name": "audit backup",
            "category": "audit",
            "tags": [
                "fishing-hunting-camping",
                "hunting",
                "license"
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
            "id": "outdoors_hunting_license_audit-hunting-license-7",
            "name": "hunting-license backup",
            "category": "hunting-license",
            "tags": [
                "fishing-hunting-camping",
                "hunting",
                "license"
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
            "id": "outdoors_hunting_license_audit-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "fishing-hunting-camping",
                "hunting",
                "license"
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
