export const config = {
    "slug": "mupad",
    "displayName": "mupad",
    "version": "1.0.0",
    "extensions": [
        ".mu"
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
            "path": "src/demo.mu",
            "content": "add := (a,b) -> a+b:\n"
        },
        {
            "path": "tests/run.mu",
            "content": "add := (a,b) -> a+b:\n"
        }
    ],
    "snippets": {
        "function": {
            "description": "function",
            "body": "add := (a,b) -> a+b:\n"
        }
    },
    "reference": "mupad syntax reference\n- Example: add := (a,b) -> a+b:\n- Comment: //\n- No CLI runner configured"
};
