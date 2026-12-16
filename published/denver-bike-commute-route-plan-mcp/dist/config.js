export const config = {
    "name": "denver-bike-commute-route-plan-mcp",
    "title": "Bike Commute Route Planner",
    "description": "Real local JSON analysis of bike commute route in the Denver lane. 25 MCP tools, no paywall.",
    "prefix": "denver_denver_bike_commute_route_plan",
    "entity": "bike commute route item",
    "categories": [
        {
            "id": "goals",
            "label": "Goals",
            "baseline": 2
        },
        {
            "id": "schedule",
            "label": "Schedule",
            "baseline": 2
        },
        {
            "id": "budget",
            "label": "Budget",
            "baseline": 2
        },
        {
            "id": "dependencies",
            "label": "Dependencies",
            "baseline": 2
        }
    ],
    "metric": {
        "id": "days_to_expiry",
        "label": "Days to deadline",
        "unit": "days",
        "target": 30,
        "direction": "higher"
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
                "goals"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "dependencies"
            ]
        }
    ],
    "sample": [
        {
            "id": "denver_denver_bike_commute_route_plan-goals-1",
            "name": "Goals primary",
            "category": "goals",
            "tags": [
                "denver",
                "denver",
                "bike"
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
            "id": "denver_denver_bike_commute_route_plan-schedule-2",
            "name": "Schedule primary",
            "category": "schedule",
            "tags": [
                "denver",
                "denver",
                "bike"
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
            "id": "denver_denver_bike_commute_route_plan-budget-3",
            "name": "Budget primary",
            "category": "budget",
            "tags": [
                "denver",
                "denver",
                "bike"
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
            "id": "denver_denver_bike_commute_route_plan-dependencies-4",
            "name": "Dependencies primary",
            "category": "dependencies",
            "tags": [
                "denver",
                "denver",
                "bike"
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
            "id": "denver_denver_bike_commute_route_plan-goals-5",
            "name": "Goals backup",
            "category": "goals",
            "tags": [
                "denver",
                "denver",
                "bike"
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
            "id": "denver_denver_bike_commute_route_plan-schedule-6",
            "name": "Schedule backup",
            "category": "schedule",
            "tags": [
                "denver",
                "denver",
                "bike"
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
            "id": "denver_denver_bike_commute_route_plan-budget-7",
            "name": "Budget backup",
            "category": "budget",
            "tags": [
                "denver",
                "denver",
                "bike"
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
            "id": "denver_denver_bike_commute_route_plan-dependencies-8",
            "name": "Dependencies backup",
            "category": "dependencies",
            "tags": [
                "denver",
                "denver",
                "bike"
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
