export const config = {
    "name": "offer-letter-guide-mcp",
    "title": "offer letter guide Guide",
    "description": "Real local JSON analysis of offer letter guide in the HR & Hiring lane. 25 MCP tools, no paywall.",
    "prefix": "hr_offer_letter_guide",
    "entity": "offer letter guide item",
    "categories": [
        {
            "id": "hr",
            "label": "hr",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "offer-letter",
            "label": "offer-letter",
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
                "hr"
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
            "id": "hr_offer_letter_guide-hr-1",
            "name": "hr primary",
            "category": "hr",
            "tags": [
                "hr-hiring",
                "offer",
                "letter"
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
            "id": "hr_offer_letter_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "hr-hiring",
                "offer",
                "letter"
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
            "id": "hr_offer_letter_guide-offer-letter-3",
            "name": "offer-letter primary",
            "category": "offer-letter",
            "tags": [
                "hr-hiring",
                "offer",
                "letter"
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
            "id": "hr_offer_letter_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "hr-hiring",
                "offer",
                "letter"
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
            "id": "hr_offer_letter_guide-hr-5",
            "name": "hr backup",
            "category": "hr",
            "tags": [
                "hr-hiring",
                "offer",
                "letter"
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
            "id": "hr_offer_letter_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "hr-hiring",
                "offer",
                "letter"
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
            "id": "hr_offer_letter_guide-offer-letter-7",
            "name": "offer-letter backup",
            "category": "offer-letter",
            "tags": [
                "hr-hiring",
                "offer",
                "letter"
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
            "id": "hr_offer_letter_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "hr-hiring",
                "offer",
                "letter"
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
