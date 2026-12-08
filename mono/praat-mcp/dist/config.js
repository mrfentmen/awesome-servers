export const config = {
    "slug": "praat",
    "displayName": "Praat",
    "version": "1.0.0",
    "extensions": [
        ".praat"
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
            "path": "src/demo.praat",
            "content": "writeInfoLine: \"hello\"\n"
        },
        {
            "path": "tests/run.praat",
            "content": "writeInfoLine: \"hello\"\n"
        }
    ],
    "snippets": {
        "function": {
            "description": "function",
            "body": "writeInfoLine: \"hello\"\n"
        }
    },
    "reference": "Praat syntax reference\n- Example: writeInfoLine: \"hello\"\n- Comment: #\n- No CLI runner configured"
};
