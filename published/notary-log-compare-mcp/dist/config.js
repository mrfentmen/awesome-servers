export const config = {
    "name": "notary-log-compare-mcp",
    "title": "notary log compare Compare",
    "description": "Real local JSON analysis of notary log compare in the Immigration & Documents lane. 25 MCP tools, no paywall.",
    "prefix": "imm_notary_log_compare",
    "entity": "notary log compare item",
    "categories": [
        {
            "id": "imm",
            "label": "imm",
            "baseline": 2
        },
        {
            "id": "compare",
            "label": "compare",
            "baseline": 2
        },
        {
            "id": "notary-log",
            "label": "notary-log",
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
                "imm"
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
            "id": "imm_notary_log_compare-imm-1",
            "name": "imm primary",
            "category": "imm",
            "tags": [
                "immigration-documents",
                "notary",
                "log"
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
            "id": "imm_notary_log_compare-compare-2",
            "name": "compare primary",
            "category": "compare",
            "tags": [
                "immigration-documents",
                "notary",
                "log"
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
            "id": "imm_notary_log_compare-notary-log-3",
            "name": "notary-log primary",
            "category": "notary-log",
            "tags": [
                "immigration-documents",
                "notary",
                "log"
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
            "id": "imm_notary_log_compare-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "immigration-documents",
                "notary",
                "log"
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
            "id": "imm_notary_log_compare-imm-5",
            "name": "imm backup",
            "category": "imm",
            "tags": [
                "immigration-documents",
                "notary",
                "log"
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
            "id": "imm_notary_log_compare-compare-6",
            "name": "compare backup",
            "category": "compare",
            "tags": [
                "immigration-documents",
                "notary",
                "log"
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
            "id": "imm_notary_log_compare-notary-log-7",
            "name": "notary-log backup",
            "category": "notary-log",
            "tags": [
                "immigration-documents",
                "notary",
                "log"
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
            "id": "imm_notary_log_compare-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "immigration-documents",
                "notary",
                "log"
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
