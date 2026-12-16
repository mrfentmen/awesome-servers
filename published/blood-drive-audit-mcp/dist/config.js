export const config = {
    "name": "blood-drive-audit-mcp",
    "title": "blood drive audit Audit",
    "description": "Real local JSON analysis of blood drive audit in the Nonprofits & Community lane. 25 MCP tools, no paywall.",
    "prefix": "nonprofit_blood_drive_audit",
    "entity": "blood drive audit item",
    "categories": [
        {
            "id": "nonprofit",
            "label": "nonprofit",
            "baseline": 2
        },
        {
            "id": "audit",
            "label": "audit",
            "baseline": 2
        },
        {
            "id": "blood-drive",
            "label": "blood-drive",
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
            "id": "nonprofit_blood_drive_audit-nonprofit-1",
            "name": "nonprofit primary",
            "category": "nonprofit",
            "tags": [
                "nonprofits-community",
                "blood",
                "drive"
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
            "id": "nonprofit_blood_drive_audit-audit-2",
            "name": "audit primary",
            "category": "audit",
            "tags": [
                "nonprofits-community",
                "blood",
                "drive"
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
            "id": "nonprofit_blood_drive_audit-blood-drive-3",
            "name": "blood-drive primary",
            "category": "blood-drive",
            "tags": [
                "nonprofits-community",
                "blood",
                "drive"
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
            "id": "nonprofit_blood_drive_audit-mcp-4",
            "name": "mcp primary",
            "category": "mcp",
            "tags": [
                "nonprofits-community",
                "blood",
                "drive"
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
            "id": "nonprofit_blood_drive_audit-nonprofit-5",
            "name": "nonprofit backup",
            "category": "nonprofit",
            "tags": [
                "nonprofits-community",
                "blood",
                "drive"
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
            "id": "nonprofit_blood_drive_audit-audit-6",
            "name": "audit backup",
            "category": "audit",
            "tags": [
                "nonprofits-community",
                "blood",
                "drive"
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
            "id": "nonprofit_blood_drive_audit-blood-drive-7",
            "name": "blood-drive backup",
            "category": "blood-drive",
            "tags": [
                "nonprofits-community",
                "blood",
                "drive"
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
            "id": "nonprofit_blood_drive_audit-mcp-8",
            "name": "mcp backup",
            "category": "mcp",
            "tags": [
                "nonprofits-community",
                "blood",
                "drive"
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
