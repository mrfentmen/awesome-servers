export const config = {
    "name": "small-business-license-permit-check-mcp",
    "title": "License and Permit Audit",
    "description": "Audit license and permit by federal, state, local, renewal coverage, cost, deadlines and dependency gaps. Real local JSON analysis, 25 MCP tools, no paywall.",
    "prefix": "small_business_license_permit",
    "entity": "license and permit item",
    "categories": [
        {
            "id": "federal",
            "label": "Federal",
            "baseline": 2
        },
        {
            "id": "state",
            "label": "State",
            "baseline": 2
        },
        {
            "id": "local",
            "label": "Local",
            "baseline": 2
        },
        {
            "id": "renewal",
            "label": "Renewal",
            "baseline": 2
        }
    ],
    "metric": {
        "id": "days_to_expiry",
        "label": "Days to deadline",
        "unit": "days",
        "target": 30,
        "direction": "higher"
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
                "federal"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "renewal"
            ]
        }
    ],
    "sample": [
        {
            "id": "small_business_license_permit-federal-1",
            "name": "Federal primary",
            "category": "federal",
            "tags": [
                "small-business",
                "compliance",
                "operations"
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
            "id": "small_business_license_permit-state-2",
            "name": "State primary",
            "category": "state",
            "tags": [
                "small-business",
                "compliance",
                "operations"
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
            "id": "small_business_license_permit-local-3",
            "name": "Local primary",
            "category": "local",
            "tags": [
                "small-business",
                "compliance",
                "operations"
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
            "id": "small_business_license_permit-renewal-4",
            "name": "Renewal primary",
            "category": "renewal",
            "tags": [
                "small-business",
                "compliance",
                "operations"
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
            "id": "small_business_license_permit-federal-5",
            "name": "Federal backup",
            "category": "federal",
            "tags": [
                "small-business",
                "compliance",
                "operations"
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
            "id": "small_business_license_permit-state-6",
            "name": "State backup",
            "category": "state",
            "tags": [
                "small-business",
                "compliance",
                "operations"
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
            "id": "small_business_license_permit-local-7",
            "name": "Local backup",
            "category": "local",
            "tags": [
                "small-business",
                "compliance",
                "operations"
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
            "id": "small_business_license_permit-renewal-8",
            "name": "Renewal backup",
            "category": "renewal",
            "tags": [
                "small-business",
                "compliance",
                "operations"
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
