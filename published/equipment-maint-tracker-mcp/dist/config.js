export const config = {
    "name": "equipment-maint-tracker-mcp",
    "title": "equipment maint tracker Tracker",
    "description": "Real local JSON analysis of equipment maint tracker in the Build & Factory lane. 25 MCP tools, no paywall.",
    "prefix": "build_equipment_maint_tracker",
    "entity": "equipment maint tracker item",
    "categories": [
        {
            "id": "build",
            "label": "build",
            "baseline": 2
        },
        {
            "id": "tracker",
            "label": "tracker",
            "baseline": 2
        },
        {
            "id": "equipment-maint",
            "label": "equipment-maint",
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
        "label": "Days since activity",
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
                "build"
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
            "id": "build_equipment_maint_tracker-build-1",
            "name": "build primary",
            "category": "build",
            "tags": [
                "build-factory",
                "equipment",
                "maint"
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
            "id": "build_equipment_maint_tracker-tracker-2",
            "name": "tracker primary",
            "category": "tracker",
            "tags": [
                "build-factory",
                "equipment",
                "maint"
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
            "id": "build_equipment_maint_tracker-equipment-maint-3",
            "name": "equipment-maint primary",
            "category": "equipment-maint",
            "tags": [
                "build-factory",
                "equipment",
                "maint"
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
            "id": "build_equipment_maint_tracker-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "build-factory",
                "equipment",
                "maint"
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
            "id": "build_equipment_maint_tracker-build-5",
            "name": "build backup",
            "category": "build",
            "tags": [
                "build-factory",
                "equipment",
                "maint"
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
            "id": "build_equipment_maint_tracker-tracker-6",
            "name": "tracker backup",
            "category": "tracker",
            "tags": [
                "build-factory",
                "equipment",
                "maint"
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
            "id": "build_equipment_maint_tracker-equipment-maint-7",
            "name": "equipment-maint backup",
            "category": "equipment-maint",
            "tags": [
                "build-factory",
                "equipment",
                "maint"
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
            "id": "build_equipment_maint_tracker-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "build-factory",
                "equipment",
                "maint"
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
