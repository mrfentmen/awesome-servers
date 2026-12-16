export const config = {
    "slug": "pawn",
    "displayName": "Pawn",
    "version": "1.0.0",
    "extensions": [
        ".pwn",
        ".inc",
        ".sma"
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
            "path": "src/demo.pwn",
            "content": "main() { print(\"hello\"); }\n"
        },
        {
            "path": "tests/run.pwn",
            "content": "main() { print(\"hello\"); }\n"
        }
    ],
    "snippets": {
        "function": {
            "description": "function",
            "body": "main() { print(\"hello\"); }\n"
        }
    },
    "reference": "Pawn syntax reference\n- Example: main() { print(\"hello\"); }\n- Comment: //\n- No CLI runner configured"
};
