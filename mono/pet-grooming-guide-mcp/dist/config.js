export const config = {
    "name": "pet-grooming-guide-mcp",
    "title": "pet grooming guide Guide",
    "description": "Real local JSON analysis of pet grooming guide in the Pets & Animals lane. 25 MCP tools, no paywall.",
    "prefix": "pets_pet_grooming_guide",
    "entity": "pet grooming guide item",
    "categories": [
        {
            "id": "pets",
            "label": "pets",
            "baseline": 2
        },
        {
            "id": "guide",
            "label": "guide",
            "baseline": 2
        },
        {
            "id": "pet-grooming",
            "label": "pet-grooming",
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
            "id": "pets_pet_grooming_guide-pets-1",
            "name": "pets primary",
            "category": "pets",
            "tags": [
                "pets-animals",
                "pet",
                "grooming"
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
            "id": "pets_pet_grooming_guide-guide-2",
            "name": "guide primary",
            "category": "guide",
            "tags": [
                "pets-animals",
                "pet",
                "grooming"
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
            "id": "pets_pet_grooming_guide-pet-grooming-3",
            "name": "pet-grooming primary",
            "category": "pet-grooming",
            "tags": [
                "pets-animals",
                "pet",
                "grooming"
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
            "id": "pets_pet_grooming_guide-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "pets-animals",
                "pet",
                "grooming"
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
            "id": "pets_pet_grooming_guide-pets-5",
            "name": "pets backup",
            "category": "pets",
            "tags": [
                "pets-animals",
                "pet",
                "grooming"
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
            "id": "pets_pet_grooming_guide-guide-6",
            "name": "guide backup",
            "category": "guide",
            "tags": [
                "pets-animals",
                "pet",
                "grooming"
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
            "id": "pets_pet_grooming_guide-pet-grooming-7",
            "name": "pet-grooming backup",
            "category": "pet-grooming",
            "tags": [
                "pets-animals",
                "pet",
                "grooming"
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
            "id": "pets_pet_grooming_guide-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "pets-animals",
                "pet",
                "grooming"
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
