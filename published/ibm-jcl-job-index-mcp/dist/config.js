export const config = {
    "name": "ibm-jcl-job-index-mcp",
    "title": "JCL Job Archive",
    "description": "Archive jcl job by category, cost, coverage and dependency gaps. Real local JSON analysis, 25 MCP tools, no paywall.",
    "prefix": "jcl_job_index",
    "entity": "JCL job archive",
    "categories": [
        {
            "id": "steps",
            "label": "Steps",
            "baseline": 2
        },
        {
            "id": "condition",
            "label": "Condition",
            "baseline": 1
        },
        {
            "id": "datasets",
            "label": "Datasets",
            "baseline": 1
        },
        {
            "id": "restart",
            "label": "Restart",
            "baseline": 1
        }
    ],
    "metric": {
        "id": "step_count",
        "label": "Step count",
        "unit": "steps",
        "target": 6,
        "direction": "lower"
    },
    "target": {
        "maxItems": 20,
        "budget": 50,
        "coverage": 0.75,
        "expiryDays": 0
    },
    "dependencies": [
        {
            "id": "steps",
            "label": "Steps",
            "categories": [
                "steps"
            ]
        },
        {
            "id": "condition",
            "label": "Condition",
            "categories": [
                "condition"
            ]
        },
        {
            "id": "datasets",
            "label": "Datasets",
            "categories": [
                "datasets"
            ]
        },
        {
            "id": "restart",
            "label": "Restart",
            "categories": [
                "restart"
            ]
        }
    ],
    "sample": [
        {
            "id": "jcl_job_index-compile-step",
            "name": "Compile step",
            "category": "steps",
            "tags": [
                "steps"
            ],
            "cost": 0,
            "quantity": 1,
            "condition": "good"
        },
        {
            "id": "jcl_job_index-condition-code",
            "name": "Condition code",
            "category": "condition",
            "tags": [
                "condition"
            ],
            "cost": 0,
            "quantity": 0,
            "condition": "good"
        },
        {
            "id": "jcl_job_index-input-dataset",
            "name": "Input dataset",
            "category": "datasets",
            "tags": [
                "datasets"
            ],
            "cost": 0,
            "quantity": 3,
            "condition": "good"
        },
        {
            "id": "jcl_job_index-restart-plan",
            "name": "Restart plan",
            "category": "restart",
            "tags": [
                "restart"
            ],
            "cost": 0,
            "quantity": 1,
            "condition": "good"
        }
    ]
};
