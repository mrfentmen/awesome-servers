export const config = {
    "name": "dogs-dog-adoption-index-mcp",
    "title": "Dog Adoption Archive",
    "description": "Archive dog adoption by category, cost, coverage and dependency gaps. Real local JSON analysis, 25 MCP tools, no paywall.",
    "prefix": "dog_adoption_index",
    "entity": "adoption item archive",
    "categories": [
        {
            "id": "housing",
            "label": "Housing",
            "baseline": 1
        },
        {
            "id": "schedule",
            "label": "Schedule",
            "baseline": 1
        },
        {
            "id": "cost",
            "label": "Cost",
            "baseline": 1
        },
        {
            "id": "care",
            "label": "Care",
            "baseline": 1
        },
        {
            "id": "supplies",
            "label": "Supplies",
            "baseline": 1
        }
    ],
    "metric": {
        "id": "readiness_score",
        "label": "Readiness score",
        "unit": "%",
        "target": 80,
        "direction": "higher"
    },
    "target": {
        "maxItems": 20,
        "budget": 1500,
        "coverage": 0.8,
        "expiryDays": 0
    },
    "dependencies": [
        {
            "id": "stable_home",
            "label": "Stable home",
            "categories": [
                "housing"
            ]
        },
        {
            "id": "routine",
            "label": "Daily routine",
            "categories": [
                "schedule"
            ]
        },
        {
            "id": "budget",
            "label": "Adoption budget",
            "categories": [
                "cost"
            ]
        },
        {
            "id": "health",
            "label": "Health plan",
            "categories": [
                "care"
            ]
        },
        {
            "id": "gear",
            "label": "Supplies",
            "categories": [
                "supplies"
            ]
        }
    ],
    "sample": [
        {
            "id": "dog_adoption_index-home",
            "name": "Landlord approval",
            "category": "housing",
            "tags": [
                "rental",
                "written"
            ],
            "cost": 0,
            "quantity": 100,
            "condition": "good"
        },
        {
            "id": "dog_adoption_index-walk",
            "name": "Daily walk plan",
            "category": "schedule",
            "tags": [
                "morning",
                "evening"
            ],
            "cost": 0,
            "quantity": 85,
            "condition": "good"
        },
        {
            "id": "dog_adoption_index-insurance",
            "name": "Pet insurance",
            "category": "cost",
            "tags": [
                "annual",
                "accident"
            ],
            "cost": 600,
            "quantity": 70,
            "condition": "fair"
        },
        {
            "id": "dog_adoption_index-vet",
            "name": "Vet contact",
            "category": "care",
            "tags": [
                "local",
                "emergency"
            ],
            "cost": 0,
            "quantity": 90,
            "condition": "good"
        },
        {
            "id": "dog_adoption_index-crate",
            "name": "Crate",
            "category": "supplies",
            "tags": [
                "medium",
                "metal"
            ],
            "cost": 80,
            "quantity": 95,
            "condition": "new"
        },
        {
            "id": "dog_adoption_index-training",
            "name": "Training class",
            "category": "care",
            "tags": [
                "puppy",
                "group"
            ],
            "cost": 180,
            "quantity": 65,
            "condition": "fair"
        }
    ]
};
