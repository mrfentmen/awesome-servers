export const config = {
    "name": "education-reading-level-match-mcp",
    "title": "Reading Level Match Audit",
    "description": "Match reading level by category, cost, coverage and dependency gaps. Real local JSON analysis, 25 MCP tools, no paywall.",
    "prefix": "reading_level_match",
    "entity": "reading resource match",
    "categories": [
        {
            "id": "phonics",
            "label": "Phonics",
            "baseline": 2
        },
        {
            "id": "vocabulary",
            "label": "Vocabulary",
            "baseline": 2
        },
        {
            "id": "fluency",
            "label": "Fluency",
            "baseline": 2
        },
        {
            "id": "comprehension",
            "label": "Comprehension",
            "baseline": 3
        }
    ],
    "metric": {
        "id": "comprehension_pct",
        "label": "Comprehension",
        "unit": "%",
        "target": 80,
        "direction": "higher"
    },
    "target": {
        "maxItems": 30,
        "budget": 100,
        "coverage": 0.75,
        "expiryDays": 0
    },
    "dependencies": [
        {
            "id": "phonics",
            "label": "Phonics",
            "categories": [
                "phonics"
            ]
        },
        {
            "id": "vocabulary",
            "label": "Vocabulary",
            "categories": [
                "vocabulary"
            ]
        },
        {
            "id": "fluency",
            "label": "Fluency",
            "categories": [
                "fluency"
            ]
        },
        {
            "id": "comprehension",
            "label": "Comprehension",
            "categories": [
                "comprehension"
            ]
        }
    ],
    "sample": [
        {
            "id": "reading_level_match-short-vowel-decodable",
            "name": "Short vowel decodable",
            "category": "phonics",
            "tags": [
                "phonics",
                "k-1"
            ],
            "cost": 6,
            "quantity": 86,
            "acquired": "2026-08-01",
            "lastUsed": "2026-11-10",
            "condition": "good"
        },
        {
            "id": "reading_level_match-blends-decodable",
            "name": "Blends decodable",
            "category": "phonics",
            "tags": [
                "phonics",
                "grade-1"
            ],
            "cost": 6,
            "quantity": 78,
            "acquired": "2026-08-01",
            "lastUsed": "2026-11-10",
            "condition": "fair"
        },
        {
            "id": "reading_level_match-tier-2-word-cards",
            "name": "Tier 2 word cards",
            "category": "vocabulary",
            "tags": [
                "vocabulary",
                "tier-2"
            ],
            "cost": 12,
            "quantity": 82,
            "acquired": "2026-08-01",
            "lastUsed": "2026-11-10",
            "condition": "good"
        },
        {
            "id": "reading_level_match-context-clue-set",
            "name": "Context clue set",
            "category": "vocabulary",
            "tags": [
                "vocabulary",
                "context"
            ],
            "cost": 8,
            "quantity": 72,
            "acquired": "2026-08-01",
            "lastUsed": "2026-11-10",
            "condition": "fair"
        },
        {
            "id": "reading_level_match-repeated-reading-passage",
            "name": "Repeated reading passage",
            "category": "fluency",
            "tags": [
                "fluency",
                "timed"
            ],
            "cost": 4,
            "quantity": 90,
            "acquired": "2026-08-01",
            "lastUsed": "2026-11-10",
            "condition": "good"
        },
        {
            "id": "reading_level_match-partner-reading-script",
            "name": "Partner reading script",
            "category": "fluency",
            "tags": [
                "fluency",
                "peer"
            ],
            "cost": 0,
            "quantity": 76,
            "acquired": "2026-08-01",
            "lastUsed": "2026-11-10",
            "condition": "good"
        },
        {
            "id": "reading_level_match-story-retell-cards",
            "name": "Story retell cards",
            "category": "comprehension",
            "tags": [
                "comprehension",
                "retell"
            ],
            "cost": 10,
            "quantity": 88,
            "acquired": "2026-08-01",
            "lastUsed": "2026-11-10",
            "condition": "good"
        },
        {
            "id": "reading_level_match-inference-practice",
            "name": "Inference practice",
            "category": "comprehension",
            "tags": [
                "comprehension",
                "inference"
            ],
            "cost": 7,
            "quantity": 68,
            "acquired": "2026-08-01",
            "lastUsed": "2026-11-10",
            "condition": "fair"
        },
        {
            "id": "reading_level_match-main-idea-passage",
            "name": "Main idea passage",
            "category": "comprehension",
            "tags": [
                "comprehension",
                "main-idea"
            ],
            "cost": 5,
            "quantity": 74,
            "acquired": "2026-08-01",
            "lastUsed": "2026-11-10",
            "condition": "good"
        }
    ]
};
