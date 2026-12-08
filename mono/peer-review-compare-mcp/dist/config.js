export const config = {
    "name": "peer-review-compare-mcp",
    "title": "peer review compare Compare",
    "description": "Real local JSON analysis of peer review compare in the Science & Lab lane. 25 MCP tools, no paywall.",
    "prefix": "sci_peer_review_compare",
    "entity": "peer review compare item",
    "categories": [
        {
            "id": "sci",
            "label": "sci",
            "baseline": 2
        },
        {
            "id": "compare",
            "label": "compare",
            "baseline": 2
        },
        {
            "id": "peer-review",
            "label": "peer-review",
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
                "sci"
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
            "id": "sci_peer_review_compare-sci-1",
            "name": "sci primary",
            "category": "sci",
            "tags": [
                "science-lab",
                "peer",
                "review"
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
            "id": "sci_peer_review_compare-compare-2",
            "name": "compare primary",
            "category": "compare",
            "tags": [
                "science-lab",
                "peer",
                "review"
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
            "id": "sci_peer_review_compare-peer-review-3",
            "name": "peer-review primary",
            "category": "peer-review",
            "tags": [
                "science-lab",
                "peer",
                "review"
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
            "id": "sci_peer_review_compare-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "science-lab",
                "peer",
                "review"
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
            "id": "sci_peer_review_compare-sci-5",
            "name": "sci backup",
            "category": "sci",
            "tags": [
                "science-lab",
                "peer",
                "review"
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
            "id": "sci_peer_review_compare-compare-6",
            "name": "compare backup",
            "category": "compare",
            "tags": [
                "science-lab",
                "peer",
                "review"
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
            "id": "sci_peer_review_compare-peer-review-7",
            "name": "peer-review backup",
            "category": "peer-review",
            "tags": [
                "science-lab",
                "peer",
                "review"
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
            "id": "sci_peer_review_compare-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "science-lab",
                "peer",
                "review"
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
