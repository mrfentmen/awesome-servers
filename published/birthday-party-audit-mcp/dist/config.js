export const config = {
    "name": "birthday-party-audit-mcp",
    "title": "birthday party audit Audit",
    "description": "Real local JSON analysis of birthday party audit in the Events & Celebrations lane. 25 MCP tools, no paywall.",
    "prefix": "events_birthday_party_audit",
    "entity": "birthday party audit item",
    "categories": [
        {
            "id": "events",
            "label": "events",
            "baseline": 2
        },
        {
            "id": "audit",
            "label": "audit",
            "baseline": 2
        },
        {
            "id": "birthday-party",
            "label": "birthday-party",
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
                "events"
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
            "id": "events_birthday_party_audit-events-1",
            "name": "events primary",
            "category": "events",
            "tags": [
                "events-celebrations",
                "birthday",
                "party"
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
            "id": "events_birthday_party_audit-audit-2",
            "name": "audit primary",
            "category": "audit",
            "tags": [
                "events-celebrations",
                "birthday",
                "party"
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
            "id": "events_birthday_party_audit-birthday-party-3",
            "name": "birthday-party primary",
            "category": "birthday-party",
            "tags": [
                "events-celebrations",
                "birthday",
                "party"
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
            "id": "events_birthday_party_audit-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "events-celebrations",
                "birthday",
                "party"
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
            "id": "events_birthday_party_audit-events-5",
            "name": "events backup",
            "category": "events",
            "tags": [
                "events-celebrations",
                "birthday",
                "party"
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
            "id": "events_birthday_party_audit-audit-6",
            "name": "audit backup",
            "category": "audit",
            "tags": [
                "events-celebrations",
                "birthday",
                "party"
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
            "id": "events_birthday_party_audit-birthday-party-7",
            "name": "birthday-party backup",
            "category": "birthday-party",
            "tags": [
                "events-celebrations",
                "birthday",
                "party"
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
            "id": "events_birthday_party_audit-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "events-celebrations",
                "birthday",
                "party"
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
