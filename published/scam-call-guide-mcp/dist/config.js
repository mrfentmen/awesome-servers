export const config = {
    "name": "scam-call-guide-mcp",
    "title": "scam call guide Guide",
    "description": "Real local JSON analysis of scam call guide in the Security & Privacy lane. 25 MCP tools, no paywall.",
    "prefix": "sec_scam_call_guide",
    "entity": "scam call guide item",
    "categories": [
        {
            "id": "sec",
            "label": "sec",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "scam-call",
            "label": "scam-call",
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
            "id": "sec_scam_call_guide-sec-1",
            "name": "sec primary",
            "category": "sec",
            "tags": [
                "security-privacy",
                "scam",
                "call"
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
            "id": "sec_scam_call_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "security-privacy",
                "scam",
                "call"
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
            "id": "sec_scam_call_guide-scam-call-3",
            "name": "scam-call primary",
            "category": "scam-call",
            "tags": [
                "security-privacy",
                "scam",
                "call"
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
            "id": "sec_scam_call_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "security-privacy",
                "scam",
                "call"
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
            "id": "sec_scam_call_guide-sec-5",
            "name": "sec backup",
            "category": "sec",
            "tags": [
                "security-privacy",
                "scam",
                "call"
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
            "id": "sec_scam_call_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "security-privacy",
                "scam",
                "call"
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
            "id": "sec_scam_call_guide-scam-call-7",
            "name": "scam-call backup",
            "category": "scam-call",
            "tags": [
                "security-privacy",
                "scam",
                "call"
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
            "id": "sec_scam_call_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "security-privacy",
                "scam",
                "call"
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
