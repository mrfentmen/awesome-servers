export const config = {
    "name": "pet-boarding-checklist-mcp",
    "title": "pet boarding checklist Checklist",
    "description": "Real local JSON analysis of pet boarding checklist in the Pets & Animals lane. 25 MCP tools, no paywall.",
    "prefix": "pets_pet_boarding_checklist",
    "entity": "pet boarding checklist item",
    "categories": [
        {
            "id": "pets",
            "label": "pets",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "pet-boarding",
            "label": "pet-boarding",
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
                "pets"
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
            "id": "pets_pet_boarding_checklist-pets-1",
            "name": "pets primary",
            "category": "pets",
            "tags": [
                "pets-animals",
                "pet",
                "boarding"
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
            "id": "pets_pet_boarding_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "pets-animals",
                "pet",
                "boarding"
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
            "id": "pets_pet_boarding_checklist-pet-boarding-3",
            "name": "pet-boarding primary",
            "category": "pet-boarding",
            "tags": [
                "pets-animals",
                "pet",
                "boarding"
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
            "id": "pets_pet_boarding_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "pets-animals",
                "pet",
                "boarding"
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
            "id": "pets_pet_boarding_checklist-pets-5",
            "name": "pets backup",
            "category": "pets",
            "tags": [
                "pets-animals",
                "pet",
                "boarding"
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
            "id": "pets_pet_boarding_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "pets-animals",
                "pet",
                "boarding"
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
            "id": "pets_pet_boarding_checklist-pet-boarding-7",
            "name": "pet-boarding backup",
            "category": "pet-boarding",
            "tags": [
                "pets-animals",
                "pet",
                "boarding"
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
            "id": "pets_pet_boarding_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "pets-animals",
                "pet",
                "boarding"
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
