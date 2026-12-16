export const config = {
    "slug": "rascript",
    "displayName": "RAScript",
    "version": "1.0.0",
    "extensions": [
        ".rascript"
    ],
    "markers": [],
    "comment": "//",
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
            "path": "src/demo.rascript",
            "content": "function add(a, b) { return a + b }\n"
        },
        {
            "path": "tests/run.rascript",
            "content": "function add(a, b) { return a + b }\n"
        }
    ],
    "snippets": {
        "function": {
            "description": "function",
            "body": "function add(a, b) { return a + b }\n"
        }
    },
    "reference": "RAScript syntax reference\n- Example: function add(a, b) { return a + b }\n- Comment: //\n- No CLI runner configured"
};
