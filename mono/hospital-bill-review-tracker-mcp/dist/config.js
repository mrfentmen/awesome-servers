export const config = {
    "name": "hospital-bill-review-tracker-mcp",
    "title": "Hospital Bill Review Tracker Tracker",
    "description": "Real local JSON analysis of hospital bill review tracker in the Hospital lane. 25 MCP tools, no paywall.",
    "prefix": "hospital_hospital_bill_review_tracker",
    "entity": "hospital bill review tracker item",
    "categories": [
        {
            "id": "models",
            "label": "Models",
            "baseline": 2
        },
        {
            "id": "prices",
            "label": "Prices",
            "baseline": 2
        },
        {
            "id": "stock",
            "label": "Stock",
            "baseline": 2
        },
        {
            "id": "shifts",
            "label": "Shifts",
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
                "models"
            ]
        },
        {
            "id": "backup",
            "label": "Backup coverage",
            "categories": [
                "shifts"
            ]
        }
    ],
    "sample": [
        {
            "id": "hospital_hospital_bill_review_tracker-models-1",
            "name": "Models primary",
            "category": "models",
            "tags": [
                "hospital",
                "hospital",
                "bill"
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
            "id": "hospital_hospital_bill_review_tracker-prices-2",
            "name": "Prices primary",
            "category": "prices",
            "tags": [
                "hospital",
                "hospital",
                "bill"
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
            "id": "hospital_hospital_bill_review_tracker-stock-3",
            "name": "Stock primary",
            "category": "stock",
            "tags": [
                "hospital",
                "hospital",
                "bill"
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
            "id": "hospital_hospital_bill_review_tracker-shifts-4",
            "name": "Shifts primary",
            "category": "shifts",
            "tags": [
                "hospital",
                "hospital",
                "bill"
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
            "id": "hospital_hospital_bill_review_tracker-models-5",
            "name": "Models backup",
            "category": "models",
            "tags": [
                "hospital",
                "hospital",
                "bill"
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
            "id": "hospital_hospital_bill_review_tracker-prices-6",
            "name": "Prices backup",
            "category": "prices",
            "tags": [
                "hospital",
                "hospital",
                "bill"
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
            "id": "hospital_hospital_bill_review_tracker-stock-7",
            "name": "Stock backup",
            "category": "stock",
            "tags": [
                "hospital",
                "hospital",
                "bill"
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
            "id": "hospital_hospital_bill_review_tracker-shifts-8",
            "name": "Shifts backup",
            "category": "shifts",
            "tags": [
                "hospital",
                "hospital",
                "bill"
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
