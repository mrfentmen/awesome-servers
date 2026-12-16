export const config = {
    "name": "ibm-cics-transaction-sim-mcp",
    "title": "CICS Transaction Simulator",
    "description": "Simulate cics transaction by category, cost, coverage and dependency gaps. Real local JSON analysis, 25 MCP tools, no paywall.",
    "prefix": "cics_transaction_sim",
    "entity": "CICS transaction simulation",
    "categories": [
        {
            "id": "names",
            "label": "Names",
            "baseline": 2
        },
        {
            "id": "programs",
            "label": "Programs",
            "baseline": 1
        },
        {
            "id": "files",
            "label": "Files",
            "baseline": 1
        },
        {
            "id": "response",
            "label": "Response",
            "baseline": 1
        }
    ],
    "metric": {
        "id": "response_ms",
        "label": "Response time",
        "unit": "ms",
        "target": 500,
        "direction": "lower"
    },
    "target": {
        "maxItems": 20,
        "budget": 200,
        "coverage": 0.75,
        "expiryDays": 0
    },
    "dependencies": [
        {
            "id": "names",
            "label": "Names",
            "categories": [
                "names"
            ]
        },
        {
            "id": "programs",
            "label": "Programs",
            "categories": [
                "programs"
            ]
        },
        {
            "id": "files",
            "label": "Files",
            "categories": [
                "files"
            ]
        },
        {
            "id": "response",
            "label": "Response",
            "categories": [
                "response"
            ]
        }
    ],
    "sample": [
        {
            "id": "cics_transaction_sim-inquiry-transaction",
            "name": "Inquiry transaction",
            "category": "names",
            "tags": [
                "names"
            ],
            "cost": 0,
            "quantity": 1,
            "condition": "good"
        },
        {
            "id": "cics_transaction_sim-program-map",
            "name": "Program map",
            "category": "programs",
            "tags": [
                "programs"
            ],
            "cost": 0,
            "quantity": 4,
            "condition": "good"
        },
        {
            "id": "cics_transaction_sim-file-control",
            "name": "File control",
            "category": "files",
            "tags": [
                "files"
            ],
            "cost": 0,
            "quantity": 2,
            "condition": "good"
        },
        {
            "id": "cics_transaction_sim-response-target",
            "name": "Response target",
            "category": "response",
            "tags": [
                "response"
            ],
            "cost": 0,
            "quantity": 250,
            "condition": "good"
        }
    ]
};
