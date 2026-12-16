export const config = {
    "slug": "nasl",
    "displayName": "NASL",
    "version": "1.0.0",
    "extensions": [
        ".nasl",
        ".inc"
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
            "path": "src/demo.nasl",
            "content": "display(\"hello\");\n"
        },
        {
            "path": "tests/run.nasl",
            "content": "display(\"hello\");\n"
        }
    ],
    "snippets": {
        "function": {
            "description": "function",
            "body": "display(\"hello\");\n"
        }
    },
    "reference": "NASL syntax reference\n- Example: display(\"hello\");\n- Comment: #\n- No CLI runner configured"
};
