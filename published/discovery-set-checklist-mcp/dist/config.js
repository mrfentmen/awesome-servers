export const config = {
    "name": "discovery-set-checklist-mcp",
    "title": "discovery set checklist Checklist",
    "description": "Real local JSON analysis of discovery set checklist in the Legal & Compliance Ops lane. 25 MCP tools, no paywall.",
    "prefix": "legalops_discovery_set_checklist",
    "entity": "discovery set checklist item",
    "categories": [
        {
            "id": "legalops",
            "label": "legalops",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "discovery-set",
            "label": "discovery-set",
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
                "legalops"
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
            "id": "legalops_discovery_set_checklist-legalops-1",
            "name": "legalops primary",
            "category": "legalops",
            "tags": [
                "legal-compliance-ops",
                "discovery",
                "set"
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
            "id": "legalops_discovery_set_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "legal-compliance-ops",
                "discovery",
                "set"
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
            "id": "legalops_discovery_set_checklist-discovery-set-3",
            "name": "discovery-set primary",
            "category": "discovery-set",
            "tags": [
                "legal-compliance-ops",
                "discovery",
                "set"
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
            "id": "legalops_discovery_set_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "legal-compliance-ops",
                "discovery",
                "set"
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
            "id": "legalops_discovery_set_checklist-legalops-5",
            "name": "legalops backup",
            "category": "legalops",
            "tags": [
                "legal-compliance-ops",
                "discovery",
                "set"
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
            "id": "legalops_discovery_set_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "legal-compliance-ops",
                "discovery",
                "set"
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
            "id": "legalops_discovery_set_checklist-discovery-set-7",
            "name": "discovery-set backup",
            "category": "discovery-set",
            "tags": [
                "legal-compliance-ops",
                "discovery",
                "set"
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
            "id": "legalops_discovery_set_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "legal-compliance-ops",
                "discovery",
                "set"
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
