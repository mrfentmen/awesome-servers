export const config = {
    "name": "job-post-checklist-mcp",
    "title": "job post checklist Checklist",
    "description": "Real local JSON analysis of job post checklist in the HR & Hiring lane. 25 MCP tools, no paywall.",
    "prefix": "hr_job_post_checklist",
    "entity": "job post checklist item",
    "categories": [
        {
            "id": "hr",
            "label": "hr",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "job-post",
            "label": "job-post",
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
            "id": "hr_job_post_checklist-hr-1",
            "name": "hr primary",
            "category": "hr",
            "tags": [
                "hr-hiring",
                "job",
                "post"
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
            "id": "hr_job_post_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "hr-hiring",
                "job",
                "post"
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
            "id": "hr_job_post_checklist-job-post-3",
            "name": "job-post primary",
            "category": "job-post",
            "tags": [
                "hr-hiring",
                "job",
                "post"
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
            "id": "hr_job_post_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "hr-hiring",
                "job",
                "post"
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
            "id": "hr_job_post_checklist-hr-5",
            "name": "hr backup",
            "category": "hr",
            "tags": [
                "hr-hiring",
                "job",
                "post"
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
            "id": "hr_job_post_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "hr-hiring",
                "job",
                "post"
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
            "id": "hr_job_post_checklist-job-post-7",
            "name": "job-post backup",
            "category": "job-post",
            "tags": [
                "hr-hiring",
                "job",
                "post"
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
            "id": "hr_job_post_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "hr-hiring",
                "job",
                "post"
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
