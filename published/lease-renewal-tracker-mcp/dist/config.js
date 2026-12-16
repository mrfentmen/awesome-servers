export const config = {
    "name": "lease-renewal-tracker-mcp",
    "title": "lease renewal tracker Tracker",
    "description": "Real local JSON analysis of lease renewal tracker in the Property & Insurance Ops lane. 25 MCP tools, no paywall.",
    "prefix": "prop_lease_renewal_tracker",
    "entity": "lease renewal tracker item",
    "categories": [
        {
            "id": "prop",
            "label": "prop",
            "baseline": 2
        },
        {
            "id": "tracker",
            "label": "tracker",
            "baseline": 2
        },
        {
            "id": "lease-renewal",
            "label": "lease-renewal",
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
                "prop"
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
            "id": "prop_lease_renewal_tracker-prop-1",
            "name": "prop primary",
            "category": "prop",
            "tags": [
                "property-insurance-ops",
                "lease",
                "renewal"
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
            "id": "prop_lease_renewal_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "property-insurance-ops",
                "lease",
                "renewal"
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
            "id": "prop_lease_renewal_tracker-lease-renewal-3",
            "name": "lease-renewal primary",
            "category": "lease-renewal",
            "tags": [
                "property-insurance-ops",
                "lease",
                "renewal"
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
            "id": "prop_lease_renewal_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "property-insurance-ops",
                "lease",
                "renewal"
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
            "id": "prop_lease_renewal_tracker-prop-5",
            "name": "prop backup",
            "category": "prop",
            "tags": [
                "property-insurance-ops",
                "lease",
                "renewal"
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
            "id": "prop_lease_renewal_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "property-insurance-ops",
                "lease",
                "renewal"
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
            "id": "prop_lease_renewal_tracker-lease-renewal-7",
            "name": "lease-renewal backup",
            "category": "lease-renewal",
            "tags": [
                "property-insurance-ops",
                "lease",
                "renewal"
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
            "id": "prop_lease_renewal_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "property-insurance-ops",
                "lease",
                "renewal"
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
