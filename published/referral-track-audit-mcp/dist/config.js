export const config = {
    "name": "referral-track-audit-mcp",
    "title": "referral track audit Audit",
    "description": "Real local JSON analysis of referral track audit in the Health & Care Work lane. 25 MCP tools, no paywall.",
    "prefix": "care_referral_track_audit",
    "entity": "referral track audit item",
    "categories": [
        {
            "id": "care",
            "label": "care",
            "baseline": 2
        },
        {
            "id": "audit",
            "label": "audit",
            "baseline": 2
        },
        {
            "id": "referral-track",
            "label": "referral-track",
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
                "care"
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
            "id": "care_referral_track_audit-care-1",
            "name": "care primary",
            "category": "care",
            "tags": [
                "health-care-work",
                "referral",
                "track"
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
            "id": "care_referral_track_audit-audit-2",
            "name": "audit primary",
            "category": "audit",
            "tags": [
                "health-care-work",
                "referral",
                "track"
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
            "id": "care_referral_track_audit-referral-track-3",
            "name": "referral-track primary",
            "category": "referral-track",
            "tags": [
                "health-care-work",
                "referral",
                "track"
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
            "id": "care_referral_track_audit-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "health-care-work",
                "referral",
                "track"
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
            "id": "care_referral_track_audit-care-5",
            "name": "care backup",
            "category": "care",
            "tags": [
                "health-care-work",
                "referral",
                "track"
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
            "id": "care_referral_track_audit-audit-6",
            "name": "audit backup",
            "category": "audit",
            "tags": [
                "health-care-work",
                "referral",
                "track"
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
            "id": "care_referral_track_audit-referral-track-7",
            "name": "referral-track backup",
            "category": "referral-track",
            "tags": [
                "health-care-work",
                "referral",
                "track"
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
            "id": "care_referral_track_audit-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "health-care-work",
                "referral",
                "track"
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
