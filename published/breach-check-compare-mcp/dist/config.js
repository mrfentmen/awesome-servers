export const config = {
    "name": "breach-check-compare-mcp",
    "title": "breach check compare Compare",
    "description": "Real local JSON analysis of breach check compare in the Security & Privacy lane. 25 MCP tools, no paywall.",
    "prefix": "sec_breach_check_compare",
    "entity": "breach check compare item",
    "categories": [
        {
            "id": "sec",
            "label": "sec",
            "baseline": 2
        },
        {
            "id": "compare",
            "label": "compare",
            "baseline": 2
        },
        {
            "id": "breach-check",
            "label": "breach-check",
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
            "id": "sec_breach_check_compare-sec-1",
            "name": "sec primary",
            "category": "sec",
            "tags": [
                "security-privacy",
                "breach",
                "check"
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
            "id": "sec_breach_check_compare-compare-2",
            "name": "compare primary",
            "category": "compare",
            "tags": [
                "security-privacy",
                "breach",
                "check"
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
            "id": "sec_breach_check_compare-breach-check-3",
            "name": "breach-check primary",
            "category": "breach-check",
            "tags": [
                "security-privacy",
                "breach",
                "check"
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
            "id": "sec_breach_check_compare-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "security-privacy",
                "breach",
                "check"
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
            "id": "sec_breach_check_compare-sec-5",
            "name": "sec backup",
            "category": "sec",
            "tags": [
                "security-privacy",
                "breach",
                "check"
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
            "id": "sec_breach_check_compare-compare-6",
            "name": "compare backup",
            "category": "compare",
            "tags": [
                "security-privacy",
                "breach",
                "check"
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
            "id": "sec_breach_check_compare-breach-check-7",
            "name": "breach-check backup",
            "category": "breach-check",
            "tags": [
                "security-privacy",
                "breach",
                "check"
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
            "id": "sec_breach_check_compare-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "security-privacy",
                "breach",
                "check"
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
