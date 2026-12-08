export const config = {
    "name": "job-search-checklist-mcp",
    "title": "job search checklist Checklist",
    "description": "Real local JSON analysis of job search checklist in the Work & Trades lane. 25 MCP tools, no paywall.",
    "prefix": "work_job_search_checklist",
    "entity": "job search checklist item",
    "categories": [
        {
            "id": "work",
            "label": "work",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "job-search",
            "label": "job-search",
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
                "work"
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
            "id": "work_job_search_checklist-work-1",
            "name": "work primary",
            "category": "work",
            "tags": [
                "work-trades",
                "job",
                "search"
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
            "id": "work_job_search_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "work-trades",
                "job",
                "search"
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
            "id": "work_job_search_checklist-job-search-3",
            "name": "job-search primary",
            "category": "job-search",
            "tags": [
                "work-trades",
                "job",
                "search"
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
            "id": "work_job_search_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "work-trades",
                "job",
                "search"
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
            "id": "work_job_search_checklist-work-5",
            "name": "work backup",
            "category": "work",
            "tags": [
                "work-trades",
                "job",
                "search"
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
            "id": "work_job_search_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "work-trades",
                "job",
                "search"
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
            "id": "work_job_search_checklist-job-search-7",
            "name": "job-search backup",
            "category": "job-search",
            "tags": [
                "work-trades",
                "job",
                "search"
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
            "id": "work_job_search_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "work-trades",
                "job",
                "search"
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
