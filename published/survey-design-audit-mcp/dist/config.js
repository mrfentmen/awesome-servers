export const config = {
    "name": "survey-design-audit-mcp",
    "title": "survey design audit Audit",
    "description": "Real local JSON analysis of survey design audit in the Science & Lab lane. 25 MCP tools, no paywall.",
    "prefix": "sci_survey_design_audit",
    "entity": "survey design audit item",
    "categories": [
        {
            "id": "sci",
            "label": "sci",
            "baseline": 2
        },
        {
            "id": "audit",
            "label": "audit",
            "baseline": 2
        },
        {
            "id": "survey-design",
            "label": "survey-design",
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
            "id": "sci_survey_design_audit-sci-1",
            "name": "sci primary",
            "category": "sci",
            "tags": [
                "science-lab",
                "survey",
                "design"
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
            "id": "sci_survey_design_audit-audit-2",
            "name": "audit primary",
            "category": "audit",
            "tags": [
                "science-lab",
                "survey",
                "design"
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
            "id": "sci_survey_design_audit-survey-design-3",
            "name": "survey-design primary",
            "category": "survey-design",
            "tags": [
                "science-lab",
                "survey",
                "design"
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
            "id": "sci_survey_design_audit-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "science-lab",
                "survey",
                "design"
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
            "id": "sci_survey_design_audit-sci-5",
            "name": "sci backup",
            "category": "sci",
            "tags": [
                "science-lab",
                "survey",
                "design"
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
            "id": "sci_survey_design_audit-audit-6",
            "name": "audit backup",
            "category": "audit",
            "tags": [
                "science-lab",
                "survey",
                "design"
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
            "id": "sci_survey_design_audit-survey-design-7",
            "name": "survey-design backup",
            "category": "survey-design",
            "tags": [
                "science-lab",
                "survey",
                "design"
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
            "id": "sci_survey_design_audit-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "science-lab",
                "survey",
                "design"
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
