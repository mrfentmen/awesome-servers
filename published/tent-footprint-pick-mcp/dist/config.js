export const config = {
    "name": "tent-footprint-pick-mcp",
    "title": "Tent Footprint Pick Compare",
    "description": "Real local JSON analysis of tent footprint pick in the Trail Camp lane. 25 MCP tools, no paywall.",
    "prefix": "trail_camp_tent_footprint_pick",
    "entity": "tent footprint pick item",
    "categories": [
        {
            "id": "rows",
            "label": "Rows",
            "baseline": 2
        },
        {
            "id": "flags",
            "label": "Flags",
            "baseline": 2
        },
        {
            "id": "totals",
            "label": "Totals",
            "baseline": 2
        },
        {
            "id": "notes",
            "label": "Notes",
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
                "rows"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "notes"
            ]
        }
    ],
    "sample": [
        {
            "id": "trail_camp_tent_footprint_pick-rows-1",
            "name": "Rows primary",
            "category": "rows",
            "tags": [
                "trail-camp",
                "tent",
                "footprint"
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
            "id": "trail_camp_tent_footprint_pick-flags-2",
            "name": "Flags primary",
            "category": "flags",
            "tags": [
                "trail-camp",
                "tent",
                "footprint"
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
            "id": "trail_camp_tent_footprint_pick-totals-3",
            "name": "Totals primary",
            "category": "totals",
            "tags": [
                "trail-camp",
                "tent",
                "footprint"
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
            "id": "trail_camp_tent_footprint_pick-notes-4",
            "name": "Notes primary",
            "category": "notes",
            "tags": [
                "trail-camp",
                "tent",
                "footprint"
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
            "id": "trail_camp_tent_footprint_pick-rows-5",
            "name": "Rows backup",
            "category": "rows",
            "tags": [
                "trail-camp",
                "tent",
                "footprint"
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
            "id": "trail_camp_tent_footprint_pick-flags-6",
            "name": "Flags backup",
            "category": "flags",
            "tags": [
                "trail-camp",
                "tent",
                "footprint"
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
            "id": "trail_camp_tent_footprint_pick-totals-7",
            "name": "Totals backup",
            "category": "totals",
            "tags": [
                "trail-camp",
                "tent",
                "footprint"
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
            "id": "trail_camp_tent_footprint_pick-notes-8",
            "name": "Notes backup",
            "category": "notes",
            "tags": [
                "trail-camp",
                "tent",
                "footprint"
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
