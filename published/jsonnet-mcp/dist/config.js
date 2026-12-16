export const config = {
    "slug": "jsonnet",
    "displayName": "Jsonnet",
    "version": "1.0.0",
    "extensions": [
        ".jsonnet",
        ".libsonnet"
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
            "path": "src/demo.jsonnet",
            "content": "{ name: 'demo' }\n"
        },
        {
            "path": "tests/run.jsonnet",
            "content": "{ name: 'demo' }\n"
        }
    ],
    "snippets": {
        "function": {
            "description": "function",
            "body": "{ name: 'demo' }\n"
        }
    },
    "reference": "Jsonnet syntax reference\n- Example: { name: 'demo' }\n- Comment: //\n- No CLI runner configured"
};
