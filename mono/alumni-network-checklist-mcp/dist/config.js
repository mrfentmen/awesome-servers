export const config = {
    "name": "alumni-network-checklist-mcp",
    "title": "alumni network checklist Checklist",
    "description": "Real local JSON analysis of alumni network checklist in the Universities lane. 25 MCP tools, no paywall.",
    "prefix": "highered_alumni_network_checklist",
    "entity": "alumni network checklist item",
    "categories": [
        {
            "id": "highered",
            "label": "highered",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "alumni-network",
            "label": "alumni-network",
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
                "highered"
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
            "id": "highered_alumni_network_checklist-highered-1",
            "name": "highered primary",
            "category": "highered",
            "tags": [
                "universities",
                "alumni",
                "network"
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
            "id": "highered_alumni_network_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "universities",
                "alumni",
                "network"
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
            "id": "highered_alumni_network_checklist-alumni-network-3",
            "name": "alumni-network primary",
            "category": "alumni-network",
            "tags": [
                "universities",
                "alumni",
                "network"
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
            "id": "highered_alumni_network_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "universities",
                "alumni",
                "network"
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
            "id": "highered_alumni_network_checklist-highered-5",
            "name": "highered backup",
            "category": "highered",
            "tags": [
                "universities",
                "alumni",
                "network"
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
            "id": "highered_alumni_network_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "universities",
                "alumni",
                "network"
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
            "id": "highered_alumni_network_checklist-alumni-network-7",
            "name": "alumni-network backup",
            "category": "alumni-network",
            "tags": [
                "universities",
                "alumni",
                "network"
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
            "id": "highered_alumni_network_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "universities",
                "alumni",
                "network"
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
