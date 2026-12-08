export const config = {
    "name": "course-catalog-guide-mcp",
    "title": "course catalog guide Guide",
    "description": "Real local JSON analysis of course catalog guide in the Universities lane. 25 MCP tools, no paywall.",
    "prefix": "highered_course_catalog_guide",
    "entity": "course catalog guide item",
    "categories": [
        {
            "id": "highered",
            "label": "highered",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "course-catalog",
            "label": "course-catalog",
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
            "id": "highered_course_catalog_guide-highered-1",
            "name": "highered primary",
            "category": "highered",
            "tags": [
                "universities",
                "course",
                "catalog"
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
            "id": "highered_course_catalog_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "universities",
                "course",
                "catalog"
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
            "id": "highered_course_catalog_guide-course-catalog-3",
            "name": "course-catalog primary",
            "category": "course-catalog",
            "tags": [
                "universities",
                "course",
                "catalog"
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
            "id": "highered_course_catalog_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "universities",
                "course",
                "catalog"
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
            "id": "highered_course_catalog_guide-highered-5",
            "name": "highered backup",
            "category": "highered",
            "tags": [
                "universities",
                "course",
                "catalog"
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
            "id": "highered_course_catalog_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "universities",
                "course",
                "catalog"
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
            "id": "highered_course_catalog_guide-course-catalog-7",
            "name": "course-catalog backup",
            "category": "course-catalog",
            "tags": [
                "universities",
                "course",
                "catalog"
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
            "id": "highered_course_catalog_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "universities",
                "course",
                "catalog"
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
