export const config = {
    "name": "mentorship-checklist-mcp",
    "title": "mentorship checklist Checklist",
    "description": "Real local JSON analysis of mentorship checklist in the Nonprofits & Community lane. 25 MCP tools, no paywall.",
    "prefix": "nonprofit_mentorship_checklist",
    "entity": "mentorship checklist item",
    "categories": [
        {
            "id": "nonprofit",
            "label": "nonprofit",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "mentorship",
            "label": "mentorship",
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
                "nonprofit"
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
            "id": "nonprofit_mentorship_checklist-nonprofit-1",
            "name": "nonprofit primary",
            "category": "nonprofit",
            "tags": [
                "nonprofits-community",
                "mentorship",
                "checklist"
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
            "id": "nonprofit_mentorship_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "nonprofits-community",
                "mentorship",
                "checklist"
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
            "id": "nonprofit_mentorship_checklist-mentorship-3",
            "name": "mentorship primary",
            "category": "mentorship",
            "tags": [
                "nonprofits-community",
                "mentorship",
                "checklist"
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
            "id": "nonprofit_mentorship_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "nonprofits-community",
                "mentorship",
                "checklist"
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
            "id": "nonprofit_mentorship_checklist-nonprofit-5",
            "name": "nonprofit backup",
            "category": "nonprofit",
            "tags": [
                "nonprofits-community",
                "mentorship",
                "checklist"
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
            "id": "nonprofit_mentorship_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "nonprofits-community",
                "mentorship",
                "checklist"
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
            "id": "nonprofit_mentorship_checklist-mentorship-7",
            "name": "mentorship backup",
            "category": "mentorship",
            "tags": [
                "nonprofits-community",
                "mentorship",
                "checklist"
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
            "id": "nonprofit_mentorship_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "nonprofits-community",
                "mentorship",
                "checklist"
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
