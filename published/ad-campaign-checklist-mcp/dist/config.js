export const config = {
    "name": "ad-campaign-checklist-mcp",
    "title": "ad campaign checklist Checklist",
    "description": "Real local JSON analysis of ad campaign checklist in the Marketing & Sales lane. 25 MCP tools, no paywall.",
    "prefix": "mkt_ad_campaign_checklist",
    "entity": "ad campaign checklist item",
    "categories": [
        {
            "id": "mkt",
            "label": "mkt",
            "baseline": 2
        },
        {
            "id": "checklist",
            "label": "checklist",
            "baseline": 2
        },
        {
            "id": "ad-campaign",
            "label": "ad-campaign",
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
                "mkt"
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
            "id": "mkt_ad_campaign_checklist-mkt-1",
            "name": "mkt primary",
            "category": "mkt",
            "tags": [
                "marketing-sales",
                "ad",
                "campaign"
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
            "id": "mkt_ad_campaign_checklist-checklist-2",
            "name": "checklist primary",
            "category": "checklist",
            "tags": [
                "marketing-sales",
                "ad",
                "campaign"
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
            "id": "mkt_ad_campaign_checklist-ad-campaign-3",
            "name": "ad-campaign primary",
            "category": "ad-campaign",
            "tags": [
                "marketing-sales",
                "ad",
                "campaign"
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
            "id": "mkt_ad_campaign_checklist-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "marketing-sales",
                "ad",
                "campaign"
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
            "id": "mkt_ad_campaign_checklist-mkt-5",
            "name": "mkt backup",
            "category": "mkt",
            "tags": [
                "marketing-sales",
                "ad",
                "campaign"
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
            "id": "mkt_ad_campaign_checklist-checklist-6",
            "name": "checklist backup",
            "category": "checklist",
            "tags": [
                "marketing-sales",
                "ad",
                "campaign"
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
            "id": "mkt_ad_campaign_checklist-ad-campaign-7",
            "name": "ad-campaign backup",
            "category": "ad-campaign",
            "tags": [
                "marketing-sales",
                "ad",
                "campaign"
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
            "id": "mkt_ad_campaign_checklist-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "marketing-sales",
                "ad",
                "campaign"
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
