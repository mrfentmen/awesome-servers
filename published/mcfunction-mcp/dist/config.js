export const config = {
    "slug": "mcfunction",
    "displayName": "mcfunction",
    "version": "1.0.0",
    "extensions": [
        ".mcfunction"
    ],
    "markers": [],
    "comment": "#",
    "stringQuotes": [
        "\""
    ],
    "symbols": [
        {
            "kind": "function",
            "pattern": "\\b(?:function|def|fn|fun|func|proc|procedure|sub|method|class|struct|enum|module|namespace|type|interface|trait|record|object)\\s+([A-Za-z_]\\w*)"
        },
        {
            "kind": "function",
            "pattern": "^\\s*(?:[A-Za-z_][\\w<>\\[\\]]*\\s+)+([A-Za-z_]\\w*)\\s*\\("
        },
        {
            "kind": "value",
            "pattern": "^([A-Za-z_]\\w*)\\s*(?::=|=|:)"
        }
    ],
    "imports": [],
    "scaffold": [
        {
            "path": "src/demo.mcfunction",
            "content": "say hello\n"
        },
        {
            "path": "tests/run.mcfunction",
            "content": "say hello\n"
        }
    ],
    "snippets": {
        "function": {
            "description": "function",
            "body": "say hello\n"
        }
    },
    "reference": "mcfunction syntax reference\n- Example: say hello\n- Comment: #\n- No CLI runner configured"
};
