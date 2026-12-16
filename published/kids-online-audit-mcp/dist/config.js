export const config = {
    "name": "kids-online-audit-mcp",
    "title": "kids online audit Audit",
    "description": "Real local JSON analysis of kids online audit in the Security & Privacy lane. 25 MCP tools, no paywall.",
    "prefix": "sec_kids_online_audit",
    "entity": "kids online audit item",
    "categories": [
        {
            "id": "sec",
            "label": "sec",
            "baseline": 2
        },
        {
            "id": "audit",
            "label": "audit",
            "baseline": 2
        },
        {
            "id": "kids-online",
            "label": "kids-online",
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
                "sec"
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
            "id": "sec_kids_online_audit-sec-1",
            "name": "sec primary",
            "category": "sec",
            "tags": [
                "security-privacy",
                "kids",
                "online"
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
            "id": "sec_kids_online_audit-audit-2",
            "name": "audit primary",
            "category": "audit",
            "tags": [
                "security-privacy",
                "kids",
                "online"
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
            "id": "sec_kids_online_audit-kids-online-3",
            "name": "kids-online primary",
            "category": "kids-online",
            "tags": [
                "security-privacy",
                "kids",
                "online"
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
            "id": "sec_kids_online_audit-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "security-privacy",
                "kids",
                "online"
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
            "id": "sec_kids_online_audit-sec-5",
            "name": "sec backup",
            "category": "sec",
            "tags": [
                "security-privacy",
                "kids",
                "online"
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
            "id": "sec_kids_online_audit-audit-6",
            "name": "audit backup",
            "category": "audit",
            "tags": [
                "security-privacy",
                "kids",
                "online"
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
            "id": "sec_kids_online_audit-kids-online-7",
            "name": "kids-online backup",
            "category": "kids-online",
            "tags": [
                "security-privacy",
                "kids",
                "online"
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
            "id": "sec_kids_online_audit-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "security-privacy",
                "kids",
                "online"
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
