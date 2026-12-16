export const config = {
    "name": "ada-audit-checklist-mcp",
    "title": "ada audit checklist Checklist",
    "description": "Real local JSON analysis of ada audit checklist in the Accessibility & Disability lane. 25 MCP tools, no paywall.",
    "prefix": "access_ada_audit_checklist",
    "entity": "ada audit checklist item",
    "categories": [
        {
            "id": "access",
            "label": "access",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "ada-audit",
            "label": "ada-audit",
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
                "access"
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
            "id": "access_ada_audit_checklist-access-1",
            "name": "access primary",
            "category": "access",
            "tags": [
                "accessibility-disability",
                "ada",
                "audit"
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
            "id": "access_ada_audit_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "accessibility-disability",
                "ada",
                "audit"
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
            "id": "access_ada_audit_checklist-ada-audit-3",
            "name": "ada-audit primary",
            "category": "ada-audit",
            "tags": [
                "accessibility-disability",
                "ada",
                "audit"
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
            "id": "access_ada_audit_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "accessibility-disability",
                "ada",
                "audit"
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
            "id": "access_ada_audit_checklist-access-5",
            "name": "access backup",
            "category": "access",
            "tags": [
                "accessibility-disability",
                "ada",
                "audit"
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
            "id": "access_ada_audit_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "accessibility-disability",
                "ada",
                "audit"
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
            "id": "access_ada_audit_checklist-ada-audit-7",
            "name": "ada-audit backup",
            "category": "ada-audit",
            "tags": [
                "accessibility-disability",
                "ada",
                "audit"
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
            "id": "access_ada_audit_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "accessibility-disability",
                "ada",
                "audit"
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
