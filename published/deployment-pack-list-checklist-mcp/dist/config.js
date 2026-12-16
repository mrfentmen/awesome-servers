export const config = {
    "name": "deployment-pack-list-checklist-mcp",
    "title": "Deployment Pack List Checklist Checklist",
    "description": "Real local JSON analysis of deployment pack list checklist in the Military lane. 25 MCP tools, no paywall.",
    "prefix": "military_deployment_pack_list_checklist",
    "entity": "deployment pack list checklist item",
    "categories": [
        {
            "id": "items",
            "label": "Items",
            "baseline": 2
        },
        {
            "id": "steps",
            "label": "Steps",
            "baseline": 2
        },
        {
            "id": "checks",
            "label": "Checks",
            "baseline": 2
        },
        {
            "id": "ready",
            "label": "Ready",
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
                "items"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "ready"
            ]
        }
    ],
    "sample": [
        {
            "id": "military_deployment_pack_list_checklist-items-1",
            "name": "Items primary",
            "category": "items",
            "tags": [
                "military",
                "deployment",
                "pack"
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
            "id": "military_deployment_pack_list_checklist-steps-2",
            "name": "Steps primary",
            "category": "steps",
            "tags": [
                "military",
                "deployment",
                "pack"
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
            "id": "military_deployment_pack_list_checklist-checks-3",
            "name": "Checks primary",
            "category": "checks",
            "tags": [
                "military",
                "deployment",
                "pack"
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
            "id": "military_deployment_pack_list_checklist-ready-4",
            "name": "Ready primary",
            "category": "ready",
            "tags": [
                "military",
                "deployment",
                "pack"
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
            "id": "military_deployment_pack_list_checklist-items-5",
            "name": "Items backup",
            "category": "items",
            "tags": [
                "military",
                "deployment",
                "pack"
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
            "id": "military_deployment_pack_list_checklist-steps-6",
            "name": "Steps backup",
            "category": "steps",
            "tags": [
                "military",
                "deployment",
                "pack"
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
            "id": "military_deployment_pack_list_checklist-checks-7",
            "name": "Checks backup",
            "category": "checks",
            "tags": [
                "military",
                "deployment",
                "pack"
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
            "id": "military_deployment_pack_list_checklist-ready-8",
            "name": "Ready backup",
            "category": "ready",
            "tags": [
                "military",
                "deployment",
                "pack"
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
