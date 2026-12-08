export const config = {
    "name": "insurance-claim-audit-mcp",
    "title": "insurance claim audit Audit",
    "description": "Real local JSON analysis of insurance claim audit in the Law & Paperwork lane. 25 MCP tools, no paywall.",
    "prefix": "law_insurance_claim_audit",
    "entity": "insurance claim audit item",
    "categories": [
        {
            "id": "law",
            "label": "law",
            "baseline": 2
        },
        {
            "id": "audit",
            "label": "audit",
            "baseline": 2
        },
        {
            "id": "insurance-claim",
            "label": "insurance-claim",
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
                "law"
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
            "id": "law_insurance_claim_audit-law-1",
            "name": "law primary",
            "category": "law",
            "tags": [
                "law-paperwork",
                "insurance",
                "claim"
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
            "id": "law_insurance_claim_audit-audit-2",
            "name": "audit primary",
            "category": "audit",
            "tags": [
                "law-paperwork",
                "insurance",
                "claim"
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
            "id": "law_insurance_claim_audit-insurance-claim-3",
            "name": "insurance-claim primary",
            "category": "insurance-claim",
            "tags": [
                "law-paperwork",
                "insurance",
                "claim"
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
            "id": "law_insurance_claim_audit-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "law-paperwork",
                "insurance",
                "claim"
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
            "id": "law_insurance_claim_audit-law-5",
            "name": "law backup",
            "category": "law",
            "tags": [
                "law-paperwork",
                "insurance",
                "claim"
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
            "id": "law_insurance_claim_audit-audit-6",
            "name": "audit backup",
            "category": "audit",
            "tags": [
                "law-paperwork",
                "insurance",
                "claim"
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
            "id": "law_insurance_claim_audit-insurance-claim-7",
            "name": "insurance-claim backup",
            "category": "insurance-claim",
            "tags": [
                "law-paperwork",
                "insurance",
                "claim"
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
            "id": "law_insurance_claim_audit-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "law-paperwork",
                "insurance",
                "claim"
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
