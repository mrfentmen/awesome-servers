export const config = {
    "name": "subcontractor-compare-mcp",
    "title": "subcontractor compare Compare",
    "description": "Real local JSON analysis of subcontractor compare in the Build & Factory lane. 25 MCP tools, no paywall.",
    "prefix": "build_subcontractor_compare",
    "entity": "subcontractor compare item",
    "categories": [
        {
            "id": "build",
            "label": "build",
            "baseline": 2
        },
        {
            "id": "compare",
            "label": "compare",
            "baseline": 2
        },
        {
            "id": "subcontractor",
            "label": "subcontractor",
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
            "id": "build_subcontractor_compare-build-1",
            "name": "build primary",
            "category": "build",
            "tags": [
                "build-factory",
                "subcontractor",
                "compare"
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
            "id": "build_subcontractor_compare-compare-2",
            "name": "compare primary",
            "category": "compare",
            "tags": [
                "build-factory",
                "subcontractor",
                "compare"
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
            "id": "build_subcontractor_compare-subcontractor-3",
            "name": "subcontractor primary",
            "category": "subcontractor",
            "tags": [
                "build-factory",
                "subcontractor",
                "compare"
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
            "id": "build_subcontractor_compare-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "build-factory",
                "subcontractor",
                "compare"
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
            "id": "build_subcontractor_compare-build-5",
            "name": "build backup",
            "category": "build",
            "tags": [
                "build-factory",
                "subcontractor",
                "compare"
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
            "id": "build_subcontractor_compare-compare-6",
            "name": "compare backup",
            "category": "compare",
            "tags": [
                "build-factory",
                "subcontractor",
                "compare"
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
            "id": "build_subcontractor_compare-subcontractor-7",
            "name": "subcontractor backup",
            "category": "subcontractor",
            "tags": [
                "build-factory",
                "subcontractor",
                "compare"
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
            "id": "build_subcontractor_compare-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "build-factory",
                "subcontractor",
                "compare"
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
