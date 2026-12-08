export const config = {
    "name": "la-film-permit-index-mcp",
    "title": "Film Permit Archive",
    "description": "Archive film permit by category, cost, coverage and dependency gaps. Real local JSON analysis, 25 MCP tools, no paywall.",
    "prefix": "film_permit_index",
    "entity": "permit item archive",
    "categories": [
        {
            "id": "permit",
            "label": "Permit",
            "baseline": 2
        },
        {
            "id": "location",
            "label": "Location",
            "baseline": 1
        },
        {
            "id": "parking",
            "label": "Parking",
            "baseline": 1
        },
        {
            "id": "insurance",
            "label": "Insurance",
            "baseline": 1
        }
    ],
    "metric": {
        "id": "permit_days",
        "label": "Permit days",
        "unit": "days",
        "target": 3,
        "direction": "higher"
    },
    "target": {
        "maxItems": 20,
        "budget": 3150,
        "coverage": 0.75,
        "expiryDays": 0
    },
    "dependencies": [
        {
            "id": "permit",
            "label": "Permit",
            "categories": [
                "permit"
            ]
        },
        {
            "id": "location",
            "label": "Location",
            "categories": [
                "location"
            ]
        },
        {
            "id": "parking",
            "label": "Parking",
            "categories": [
                "parking"
            ]
        },
        {
            "id": "insurance",
            "label": "Insurance",
            "categories": [
                "insurance"
            ]
        }
    ],
    "sample": [
        {
            "id": "film_permit_index-film-permit",
            "name": "Film permit",
            "category": "permit",
            "tags": [
                "permit"
            ],
            "cost": 600,
            "quantity": 5,
            "condition": "good"
        },
        {
            "id": "film_permit_index-location-fee",
            "name": "Location fee",
            "category": "location",
            "tags": [
                "location"
            ],
            "cost": 1200,
            "quantity": 1,
            "condition": "good"
        },
        {
            "id": "film_permit_index-parking-plan",
            "name": "Parking plan",
            "category": "parking",
            "tags": [
                "parking"
            ],
            "cost": 300,
            "quantity": 4,
            "condition": "good"
        },
        {
            "id": "film_permit_index-insurance-certificate",
            "name": "Insurance certificate",
            "category": "insurance",
            "tags": [
                "insurance"
            ],
            "cost": 500,
            "quantity": 1,
            "condition": "good"
        }
    ]
};
