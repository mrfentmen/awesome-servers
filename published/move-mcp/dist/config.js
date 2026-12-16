export const config = {
    "slug": "move",
    "displayName": "Move",
    "version": "1.0.0",
    "extensions": [
        ".move"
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
            "path": "src/demo.move",
            "content": "module 0x1::demo { public fun main() {} }\n"
        },
        {
            "path": "tests/run.move",
            "content": "module 0x1::demo { public fun main() {} }\n"
        }
    ],
    "snippets": {
        "function": {
            "description": "function",
            "body": "module 0x1::demo { public fun main() {} }\n"
        }
    },
    "reference": "Move syntax reference\n- Example: module 0x1::demo { public fun main() {} }\n- Comment: //\n- No CLI runner configured"
};
