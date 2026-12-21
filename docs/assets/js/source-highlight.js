/**
 * Small JavaScript syntax highlighter for the docs source viewer.
 * Uses a character scanner so regex literals, nested template literals
 * and strings cannot leak into the rest of the file.
 * @module docs/source-highlight
 */

const KEYWORDS = new Set([
    "as",
    "async",
    "await",
    "break",
    "case",
    "catch",
    "class",
    "const",
    "continue",
    "debugger",
    "default",
    "delete",
    "do",
    "else",
    "export",
    "extends",
    "finally",
    "for",
    "from",
    "function",
    "get",
    "if",
    "import",
    "in",
    "instanceof",
    "let",
    "new",
    "of",
    "return",
    "set",
    "static",
    "switch",
    "throw",
    "try",
    "typeof",
    "var",
    "void",
    "while",
    "with",
    "yield"
]);

const LITERALS = new Set(["true", "false", "null", "undefined", "this", "super", "NaN", "Infinity"]);

const REGEX_BEFORE_KEYWORDS = new Set([
    "await",
    "case",
    "delete",
    "do",
    "else",
    "in",
    "instanceof",
    "new",
    "of",
    "return",
    "throw",
    "typeof",
    "void",
    "yield"
]);

const NUMBER_RE = /^(?:0[xXbBoO][0-9a-fA-F_]+n?|\d[\d_]*(?:\.[\d_]*)?(?:[eE][+-]?\d+)?n?|\.\d[\d_]*(?:[eE][+-]?\d+)?)/;

function escapeHTML(value) {
    return String(value == null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function isIdentStart(ch) {
    if (!ch) return false;
    const code = ch.charCodeAt(0);
    return (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || ch === "_" || ch === "$" || code > 127;
}

function isIdentPart(ch) {
    if (!ch) return false;
    const code = ch.charCodeAt(0);
    return isIdentStart(ch) || (code >= 48 && code <= 57);
}

function isDigit(ch) {
    return ch >= "0" && ch <= "9";
}

/**
 * Converts source text into HTML with color token spans.
 * @param {string} source Source code text.
 * @returns {string} HTML string.
 */
export function highlightSource(source) {
    const text = String(source || "");
    const len = text.length;
    let i = 0;
    let prev = null;

    function regexAllowed() {
        if (!prev) return true;
        if (prev.type === "punct") return prev.value !== ")" && prev.value !== "]" && prev.value !== "}";
        if (prev.type === "word") return REGEX_BEFORE_KEYWORDS.has(prev.value);
        return false;
    }

    function span(cls, value) {
        return `<span class="tok-${cls}">${escapeHTML(value)}</span>`;
    }

    function readString(quote) {
        const start = i;
        i++;
        while (i < len) {
            const ch = text[i];
            if (ch === "\\") {
                i += 2;
            } else if (ch === quote) {
                i++;
                break;
            } else if (ch === "\n") {
                break;
            } else {
                i++;
            }
        }
        return text.slice(start, Math.min(i, len));
    }

    function tryReadRegex() {
        const start = i;
        let j = i + 1;
        let inClass = false;
        while (j < len) {
            const ch = text[j];
            if (ch === "\\") {
                j += 2;
            } else if (ch === "\n") {
                return null;
            } else if (inClass) {
                if (ch === "]") inClass = false;
                j++;
            } else if (ch === "[") {
                inClass = true;
                j++;
            } else if (ch === "/") {
                j++;
                while (j < len && isIdentPart(text[j])) j++;
                i = j;
                return text.slice(start, i);
            } else {
                j++;
            }
        }
        return null;
    }

    function scan(stopAtBrace) {
        let out = "";
        let depth = 0;
        while (i < len) {
            const ch = text[i];
            if (ch === "\n" || ch === "\r" || ch === " " || ch === "\t") {
                const start = i;
                while (i < len && (text[i] === "\n" || text[i] === "\r" || text[i] === " " || text[i] === "\t")) i++;
                out += escapeHTML(text.slice(start, i));
            } else if (ch === "/" && text[i + 1] === "/") {
                const start = i;
                while (i < len && text[i] !== "\n") i++;
                out += span("cm", text.slice(start, i));
            } else if (ch === "/" && text[i + 1] === "*") {
                const start = i;
                const end = text.indexOf("*/", i + 2);
                i = end === -1 ? len : end + 2;
                out += span("cm", text.slice(start, i));
            } else if (ch === "/" && regexAllowed()) {
                const regex = tryReadRegex();
                if (regex != null) {
                    out += span("re", regex);
                    prev = { type: "literal", value: regex };
                } else {
                    i++;
                    out += span("pun", "/");
                    prev = { type: "punct", value: "/" };
                }
            } else if (ch === '"' || ch === "'") {
                const str = readString(ch);
                out += span("str", str);
                prev = { type: "literal", value: str };
            } else if (ch === "`") {
                out += readTemplate();
                prev = { type: "literal", value: "`" };
            } else if (isIdentStart(ch)) {
                const start = i;
                i++;
                while (i < len && isIdentPart(text[i])) i++;
                const word = text.slice(start, i);
                if (KEYWORDS.has(word)) {
                    out += span("kw", word);
                } else if (LITERALS.has(word)) {
                    out += span("lit", word);
                } else {
                    let j = i;
                    while (j < len && (text[j] === " " || text[j] === "\t")) j++;
                    if (text[j] === "(") {
                        out += span("fn", word);
                    } else {
                        out += escapeHTML(word);
                    }
                }
                prev = { type: "word", value: word };
            } else if (isDigit(ch) || (ch === "." && isDigit(text[i + 1]))) {
                const match = NUMBER_RE.exec(text.slice(i));
                const num = match ? match[0] : ch;
                i += num.length;
                out += span("num", num);
                prev = { type: "literal", value: num };
            } else if (ch === "{") {
                depth++;
                i++;
                out += span("pun", ch);
                prev = { type: "punct", value: ch };
            } else if (ch === "}") {
                if (stopAtBrace && depth === 0) {
                    i++;
                    return out;
                }
                depth--;
                i++;
                out += span("pun", ch);
                prev = { type: "punct", value: ch };
            } else {
                i++;
                out += span("pun", ch);
                prev = { type: "punct", value: ch };
            }
        }
        return out;
    }

    function readTemplate() {
        let out = span("str", "`");
        i++;
        let segment = "";
        while (i < len) {
            const ch = text[i];
            if (ch === "\\") {
                segment += text.slice(i, i + 2);
                i += 2;
            } else if (ch === "`") {
                i++;
                out += span("str", segment + "`");
                return out;
            } else if (ch === "$" && text[i + 1] === "{") {
                out += span("str", segment);
                segment = "";
                out += span("pun", "${");
                i += 2;
                const savedPrev = prev;
                prev = null;
                out += scan(true);
                prev = savedPrev;
                out += span("pun", "}");
            } else {
                segment += ch;
                i++;
            }
        }
        out += span("str", segment);
        return out;
    }

    return scan(false);
}
