/**
 * Dissects a JavaScript module and builds a class/component overview.
 * @module docs/class-analysis
 */

import {
    FORM_COMPONENT_META,
    SHARED_INPUT_VARIABLES,
    GLOBAL_CSS_VAR_DESCRIPTIONS,
    INTERNAL_CSS_VARIABLES
} from "./form-component-meta.js";

function isIdentStart(ch) {
    return !!ch && /[A-Za-z_$]/.test(ch);
}

function isIdentPart(ch) {
    return !!ch && /[\w$]/.test(ch);
}

function skipLineComment(src, i) {
    const end = src.indexOf("\n", i);
    return end === -1 ? src.length : end + 1;
}

function skipBlockComment(src, i) {
    const end = src.indexOf("*/", i + 2);
    return end === -1 ? src.length : end + 2;
}

function findMatching(src, start) {
    const open = src[start];
    const close = open === "{" ? "}" : open === "(" ? ")" : "]";
    let depth = 0;
    let i = start;
    while (i < src.length) {
        const ch = src[i];
        if (ch === "/" && src[i + 1] === "/") {
            i = skipLineComment(src, i);
            continue;
        }
        if (ch === "/" && src[i + 1] === "*") {
            i = skipBlockComment(src, i);
            continue;
        }
        if (ch === '"' || ch === "'" || ch === "`") {
            i = skipQuoted(src, i);
            continue;
        }
        if (ch === open) depth++;
        else if (ch === close) {
            depth--;
            if (depth === 0) return i;
        }
        i++;
    }
    return src.length - 1;
}

function skipQuoted(src, i) {
    const quote = src[i];
    i += 1;
    while (i < src.length) {
        const ch = src[i];
        if (ch === "\\") {
            i += 2;
            continue;
        }
        if (quote === "`" && ch === "$" && src[i + 1] === "{") {
            const close = findMatching(src, i + 1);
            i = close + 1;
            continue;
        }
        if (ch === quote) return i + 1;
        if (ch === "\n" && quote !== "`") return i + 1;
        i += 1;
    }
    return i;
}

function skipWhitespace(src, i) {
    while (i < src.length && /\s/.test(src[i])) i++;
    return i;
}

function skipCommentsAndWhitespace(src, i) {
    while (i < src.length) {
        if (/\s/.test(src[i])) {
            i++;
            continue;
        }
        if (src[i] === "/" && src[i + 1] === "/") {
            i = skipLineComment(src, i);
            continue;
        }
        if (src[i] === "/" && src[i + 1] === "*") {
            i = skipBlockComment(src, i);
            continue;
        }
        break;
    }
    return i;
}

function readWord(src, i) {
    let j = i;
    while (j < src.length && isIdentPart(src[j])) j++;
    return src.slice(i, j);
}

function parseParamTag(text) {
    let rest = text.trim();
    let type = "";
    let optional = false;
    let defaultValue = "";
    let name = "";
    let description = "";
    const typeMatch = /^\{([^}]*)\}\s*/.exec(rest);
    if (typeMatch) {
        type = typeMatch[1].trim();
        rest = rest.slice(typeMatch[0].length);
    }
    const nameMatch = /^(\[[^\]]+\]|[^\s-]+)\s*(?:-\s*)?([\s\S]*)$/.exec(rest);
    if (nameMatch) {
        let rawName = nameMatch[1];
        description = nameMatch[2].trim();
        if (rawName.startsWith("[") && rawName.endsWith("]")) {
            optional = true;
            rawName = rawName.slice(1, -1);
            const eq = rawName.indexOf("=");
            if (eq > -1) {
                defaultValue = rawName.slice(eq + 1).trim();
                rawName = rawName.slice(0, eq).trim();
            }
        }
        name = rawName;
    }
    return { name, type, optional, default: defaultValue, description: description.replace(/\s+/g, " ").trim() };
}

function parseReturnTag(text) {
    let rest = text.trim();
    let type = "";
    const typeMatch = /^\{([^}]*)\}\s*/.exec(rest);
    if (typeMatch) {
        type = typeMatch[1].trim();
        rest = rest.slice(typeMatch[0].length);
    }
    return { type, description: rest.replace(/\s+/g, " ").trim() };
}

function splitAutodocEntry(entry) {
    let colon = -1;
    let inTicks = false;
    for (let i = 0; i < entry.length; i++) {
        const ch = entry[i];
        if (ch === "`") inTicks = !inTicks;
        else if (ch === ":" && !inTicks) {
            colon = i;
            break;
        }
    }
    const left = (colon > -1 ? entry.slice(0, colon) : entry).trim();
    const description = colon > -1 ? entry.slice(colon + 1).trim() : "";
    const names = [];
    const nameRe = /`([^`]+)`/g;
    let nameMatch;
    while ((nameMatch = nameRe.exec(left))) {
        const rawName = nameMatch[1].trim();
        const cleanName = rawName.split("=")[0].trim();
        if (cleanName) names.push(cleanName);
    }
    const typeMatch = /\]\s*\(([^)]+)\)\s*$/.exec(left);
    const type = typeMatch ? typeMatch[1].trim() : "";
    return { names, type, description };
}

function parseAutodocLines(descLines) {
    const auto = {
        tag: "",
        className: "",
        overview: "",
        features: [],
        example: "",
        attributes: [],
        properties: [],
        cssVariables: [],
        parts: []
    };
    let section = "";
    for (const rawLine of descLines) {
        const line = rawLine.trim();
        if (!line || line === "AUTODOC:START" || line === "AUTODOC:END") continue;
        let match;
        if ((match = /^Component:\s*(.*)$/.exec(line))) {
            const tagMatch = /<([^>]+)>/.exec(match[1]);
            auto.tag = tagMatch ? tagMatch[1].trim() : match[1].trim();
            section = "";
            continue;
        }
        if ((match = /^Class:\s*(.*)$/.exec(line))) {
            auto.className = match[1].trim();
            section = "";
            continue;
        }
        if ((match = /^Overview:\s*(.*)$/.exec(line))) {
            auto.overview = match[1].trim();
            section = "overview";
            continue;
        }
        if (/^Features:?$/i.test(line)) {
            section = "features";
            continue;
        }
        if (/^Example:?$/i.test(line)) {
            section = "example";
            continue;
        }
        if (/^Attribute Reference:?$/i.test(line)) {
            section = "attributes";
            continue;
        }
        if (/^Property Reference:?$/i.test(line)) {
            section = "properties";
            continue;
        }
        if (/^CSS Variables:?$/i.test(line)) {
            section = "cssVariables";
            continue;
        }
        if (/^Part Names:?$/i.test(line)) {
            section = "parts";
            continue;
        }
        if (section === "overview") {
            auto.overview = (auto.overview + " " + line).trim();
            continue;
        }
        if (section === "example") {
            const code = line.replace(/^`+|`+$/g, "").trim();
            auto.example = (auto.example ? auto.example + " " : "") + code;
            continue;
        }
        if (section === "features") {
            if (/^-+\s/.test(line)) auto.features.push(line.replace(/^-+\s*/, "").trim());
            continue;
        }
        if (section === "attributes" || section === "properties") {
            if (!/^-+\s/.test(line)) continue;
            const entry = line.replace(/^-+\s*/, "").trim();
            const parsed = splitAutodocEntry(entry);
            for (const name of parsed.names) {
                auto[section].push({
                    name,
                    type: parsed.type,
                    description: parsed.description
                });
            }
            continue;
        }
        if (section === "cssVariables") {
            if (/^-+\s/.test(line)) {
                const entry = line.replace(/^-+\s*/, "").trim();
                if (/^none\b/i.test(entry) || /^inherits\b/i.test(entry)) continue;
                const parsed = splitAutodocEntry(entry);
                for (const name of parsed.names) {
                    auto.cssVariables.push({ name, description: parsed.description });
                }
            }
            continue;
        }
        if (section === "parts") {
            if (/^-+\s/.test(line)) auto.parts.push(line.replace(/^-+\s*/, "").trim());
            continue;
        }
    }
    return auto;
}

function parseJSDoc(raw) {
    const body = raw.replace(/^\/\*+/, "").replace(/\*\/$/, "");
    const lines = body.split(/\r?\n/).map((line) => line.replace(/^\s*\*\s?/, "").trimEnd());
    const descLines = [];
    const tags = [];
    let current = null;
    for (const line of lines) {
        const trimmed = line.trim();
        if (/^@[\w-]+/.test(trimmed)) {
            const match = /^@([\w-]+)\s*([\s\S]*)$/.exec(trimmed);
            current = { name: match[1], text: match[2] || "" };
            tags.push(current);
        } else if (current) {
            current.text += (current.text ? "\n" : "") + trimmed;
        } else if (trimmed) {
            descLines.push(trimmed);
        }
    }
    let description = descLines.join(" ").replace(/\s+/g, " ").trim();
    let autodoc = null;
    if (descLines.some((line) => line.includes("AUTODOC:START"))) {
        autodoc = parseAutodocLines(descLines);
        description = autodoc.overview || "";
    }
    const params = [];
    const attributes = [];
    const properties = [];
    let returns = null;
    let example = "";
    let preview = "";
    let previewUrl = "";
    let previewPath = "";
    let previewHeight = "";
    let descriptionTag = "";
    let title = "";
    let extendsName = "";
    let since = "";
    let deprecated = "";
    let author = "";
    const see = [];
    const extra = [];
    const ignore = new Set([
        "module",
        "class",
        "static",
        "async",
        "private",
        "protected",
        "public",
        "readonly",
        "abstract",
        "override",
        "type",
        "generator",
        "constructor",
        "default"
    ]);
    for (const tag of tags) {
        const text = tag.text.trim();
        if (tag.name === "param" || tag.name === "arg" || tag.name === "argument") {
            params.push(parseParamTag(tag.text));
        } else if (tag.name === "returns" || tag.name === "return") {
            returns = parseReturnTag(tag.text);
        } else if (tag.name === "example") {
            example += (example ? "\n" : "") + text;
        } else if (tag.name === "preview") {
            preview += (preview ? "\n" : "") + text;
        } else if (tag.name === "preview-url") {
            previewUrl = text;
        } else if (tag.name === "preview-path") {
            previewPath = text;
        } else if (tag.name === "preview-height") {
            previewHeight = text;
        } else if (["description", "desc", "summary"].includes(tag.name)) {
            const clean = text.replace(/\s+/g, " ").trim();
            if (clean) descriptionTag = descriptionTag ? descriptionTag + " " + clean : clean;
        } else if (tag.name === "title") {
            title = text;
        } else if (tag.name === "extends") {
            extendsName = text;
        } else if (tag.name === "since") {
            since = text;
        } else if (tag.name === "deprecated") {
            deprecated = text || "Deprecated.";
        } else if (tag.name === "author") {
            author = text;
        } else if (tag.name === "see" || tag.name === "link") {
            if (text) see.push(text);
        } else if (tag.name === "attribute" || tag.name === "attr") {
            const parsed = parseParamTag(tag.text);
            if (parsed.name) attributes.push(parsed);
        } else if (tag.name === "property" || tag.name === "prop") {
            const parsed = parseParamTag(tag.text);
            if (parsed.name) properties.push(parsed);
        } else if (!ignore.has(tag.name)) {
            extra.push({ name: tag.name, text: text.replace(/\s+/g, " ") });
        }
    }
    if (descriptionTag) description = descriptionTag;
    return {
        description,
        title,
        extends: extendsName,
        since,
        deprecated,
        author,
        see,
        params,
        attributes,
        properties,
        returns,
        example: example.trim(),
        preview: preview.trim(),
        previewUrl: previewUrl.trim(),
        previewPath: previewPath.trim(),
        previewHeight: previewHeight.trim(),
        tags: extra,
        autodoc,
        hasModule: tags.some((tag) => tag.name === "module")
    };
}

function collectJSDoc(src) {
    const docs = [];
    let i = 0;
    while (i < src.length) {
        const ch = src[i];
        if (ch === "/" && src[i + 1] === "/") {
            i = skipLineComment(src, i);
            continue;
        }
        if (ch === "/" && src[i + 1] === "*") {
            const end = src.indexOf("*/", i + 2);
            const stop = end === -1 ? src.length : end + 2;
            const raw = src.slice(i, stop);
            const isDoc = src[i + 2] === "*" && src[i + 3] !== "/";
            if (isDoc || raw.includes("AUTODOC:START")) {
                docs.push({ start: i, end: stop, doc: parseJSDoc(raw) });
            }
            i = stop;
            continue;
        }
        if (ch === '"' || ch === "'" || ch === "`") {
            i = skipQuoted(src, i);
            continue;
        }
        i++;
    }
    return docs;
}

function findDocBefore(src, docs, pos) {
    for (let i = docs.length - 1; i >= 0; i--) {
        const entry = docs[i];
        if (entry.end > pos) continue;
        if (src.slice(entry.end, pos).trim() === "") return entry.doc;
        return null;
    }
    return null;
}

function splitTopLevel(text, separator = ",") {
    const parts = [];
    let depth = 0;
    let current = "";
    let i = 0;
    while (i < text.length) {
        const ch = text[i];
        if (ch === '"' || ch === "'" || ch === "`") {
            const end = skipQuoted(text, i);
            current += text.slice(i, end);
            i = end;
            continue;
        }
        if (ch === "(" || ch === "[" || ch === "{") depth++;
        else if (ch === ")" || ch === "]" || ch === "}") depth--;
        if (ch === separator && depth === 0) {
            parts.push(current.trim());
            current = "";
            i++;
            continue;
        }
        current += ch;
        i++;
    }
    if (current.trim()) parts.push(current.trim());
    return parts;
}

function findTopLevelChar(text, target) {
    let depth = 0;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === '"' || ch === "'" || ch === "`") {
            i = skipQuoted(text, i) - 1;
            continue;
        }
        if (ch === "(" || ch === "[" || ch === "{") depth++;
        else if (ch === ")" || ch === "]" || ch === "}") depth--;
        else if (ch === target && depth === 0) return i;
    }
    return -1;
}

function parseParams(paramStr, docParams = []) {
    return splitTopLevel(paramStr)
        .filter(Boolean)
        .filter((param) => param !== "this")
        .map((raw) => {
            const rest = raw.startsWith("...");
            const clean = rest ? raw.slice(3).trim() : raw.trim();
            const eq = findTopLevelChar(clean, "=");
            const left = eq > -1 ? clean.slice(0, eq).trim() : clean;
            const defaultVal = eq > -1 ? clean.slice(eq + 1).trim() : "";
            const nameMatch = /^([A-Za-z_$][\w$]*)/.exec(left);
            const name = nameMatch ? nameMatch[1] : left;
            const doc =
                docParams.find((p) => p.name === name) ||
                docParams.find((p) => p.name === "..." + name) ||
                docParams.find((p) => p.name === name.replace(/^\[|\]$/g, "").split("=")[0]) ||
                {};
            return {
                name: rest ? "..." + name : name,
                label: raw,
                type: doc.type || "",
                optional: !!doc.optional || !!defaultVal,
                default: defaultVal || doc.default || "",
                description: doc.description || ""
            };
        });
}

function buildSignature(name, params, options = {}) {
    const { isStatic = false, isAsync = false, isGenerator = false, accessor = "" } = options;
    const prefix = [isStatic ? "static " : "", isAsync ? "async " : "", accessor ? accessor + " " : "", isGenerator ? "*" : ""].join("");
    if (accessor === "get") return prefix + name;
    return prefix + name + "(" + params.map((param) => param.label).join(", ") + ")";
}

function shorten(value, max = 180) {
    const clean = String(value || "").replace(/\s+/g, " ").trim();
    return clean.length > max ? clean.slice(0, max - 1) + "…" : clean;
}

function looksLikeNewMember(src, i) {
    const ahead = src.slice(i, i + 120);
    return /^(\/\*\*|\/\/|export\b|import\b|const\b|let\b|var\b|function\b|class\b|static\b|async\b|get\b|set\b|#?[A-Za-z_$][\w$]*\s*[=(;]|\*\s*[A-Za-z_$])/.test(
        ahead
    );
}

function scanValue(src, start, limit) {
    let depth = 0;
    let i = start;
    while (i < limit) {
        const ch = src[i];
        if (ch === "/" && src[i + 1] === "/") {
            i = skipLineComment(src, i);
            continue;
        }
        if (ch === "/" && src[i + 1] === "*") {
            i = skipBlockComment(src, i);
            continue;
        }
        if (ch === '"' || ch === "'" || ch === "`") {
            i = skipQuoted(src, i);
            if (i > limit) i = limit;
            continue;
        }
        if (ch === "(" || ch === "[" || ch === "{") {
            depth++;
            i++;
            continue;
        }
        if (ch === ")" || ch === "]" || ch === "}") {
            if (depth === 0) return { end: i, next: i };
            depth--;
            i++;
            continue;
        }
        if (depth === 0 && ch === ";") return { end: i, next: i + 1 };
        if (depth === 0 && ch === "\n") {
            const before = src.slice(start, i).trimEnd();
            const last = before[before.length - 1] || "";
            const nextIdx = skipWhitespace(src, i);
            const nextChar = src[nextIdx] || "";
            const continues = /[=+\-*/%&|?:.,(\[{]/.test(last);
            const nextContinues = /^[+\-*/%&|?:.)\]},]/.test(nextChar);
            if (!continues && !nextContinues && looksLikeNewMember(src, nextIdx)) {
                return { end: i, next: i };
            }
        }
        i++;
    }
    return { end: limit, next: limit };
}

function parseClassBody(src, start, end, jsdocs) {
    const members = {
        constructor: null,
        staticFields: [],
        fields: [],
        staticMethods: [],
        methods: [],
        staticGetters: [],
        getters: [],
        staticSetters: [],
        setters: []
    };
    let i = start;
    let pendingDoc = null;
    while (i < end) {
        i = skipWhitespace(src, i);
        if (i >= end) break;
        if (src[i] === "/" && src[i + 1] === "/") {
            i = skipLineComment(src, i);
            continue;
        }
        if (src[i] === "/" && src[i + 1] === "*") {
            if (src[i + 2] === "*" && src[i + 3] !== "/") {
                const stop = src.indexOf("*/", i + 3);
                const docEnd = stop === -1 ? end : stop + 2;
                pendingDoc = parseJSDoc(src.slice(i, docEnd));
                i = docEnd;
                continue;
            }
            i = skipBlockComment(src, i);
            continue;
        }
        if (src[i] === ";") {
            i++;
            continue;
        }

        const memberStart = i;
        const doc = pendingDoc || findDocBefore(src, jsdocs, memberStart);
        pendingDoc = null;

        if (src.startsWith("static", i) && !isIdentPart(src[i + 6])) {
            const afterStatic = skipCommentsAndWhitespace(src, i + 6);
            if (src[afterStatic] === "{") {
                i = findMatching(src, afterStatic) + 1;
                continue;
            }
        }

        let isStatic = false;
        let isAsync = false;
        let accessor = "";
        let isGenerator = false;

        while (i < end) {
            i = skipCommentsAndWhitespace(src, i);
            const ch = src[i];
            if (ch === "*") {
                isGenerator = true;
                i++;
                continue;
            }
            if (!isIdentStart(ch)) break;
            const word = readWord(src, i);
            const after = skipCommentsAndWhitespace(src, i + word.length);
            const nextCh = src[after];
            if (word === "static" && nextCh !== "(" && nextCh !== "=" && nextCh !== ";" && nextCh !== ",") {
                isStatic = true;
                i = after;
                continue;
            }
            if (word === "async" && nextCh !== "(" && nextCh !== "=" && nextCh !== ";" && nextCh !== ",") {
                isAsync = true;
                i = after;
                continue;
            }
            if ((word === "get" || word === "set") && nextCh !== "(" && nextCh !== "=" && nextCh !== ";" && nextCh !== "," && nextCh !== "}") {
                accessor = word;
                i = after;
                continue;
            }
            break;
        }

        i = skipCommentsAndWhitespace(src, i);
        let name = "";
        if (src[i] === "#") {
            const privateName = readWord(src, i + 1);
            name = "#" + privateName;
            i = skipCommentsAndWhitespace(src, i + 1 + privateName.length);
        } else if (src[i] === "[") {
            const close = findMatching(src, i);
            name = src.slice(i, close + 1);
            i = skipCommentsAndWhitespace(src, close + 1);
        } else if (src[i] === '"' || src[i] === "'") {
            const stop = skipQuoted(src, i);
            name = src.slice(i, stop);
            i = skipCommentsAndWhitespace(src, stop);
        } else if (isIdentStart(src[i])) {
            name = readWord(src, i);
            i = skipCommentsAndWhitespace(src, i + name.length);
        } else {
            i++;
            continue;
        }

        if (src[i] === "(") {
            const closeParen = findMatching(src, i);
            const paramStr = src.slice(i + 1, closeParen);
            let after = skipCommentsAndWhitespace(src, closeParen + 1);
            let body = "";
            if (src[after] === "{") {
                const bodyEnd = findMatching(src, after);
                body = src.slice(after + 1, bodyEnd);
                after = bodyEnd + 1;
            } else if (src[after] === ";") {
                after += 1;
            }
            const params = parseParams(paramStr, doc?.params || []);
            const kind = name === "constructor" ? "constructor" : accessor || "method";
            const info = {
                name,
                params,
                doc,
                kind,
                body,
                isStatic,
                isAsync,
                isGenerator,
                signature: buildSignature(name, params, { isStatic, isAsync, isGenerator, accessor })
            };
            if (name === "constructor") members.constructor = info;
            else if (accessor === "get") (isStatic ? members.staticGetters : members.getters).push(info);
            else if (accessor === "set") (isStatic ? members.staticSetters : members.setters).push(info);
            else (isStatic ? members.staticMethods : members.methods).push(info);
            i = after;
        } else {
            let value = "";
            let rawValue = "";
            if (src[i] === "=") {
                const scan = scanValue(src, i + 1, end);
                rawValue = src.slice(i + 1, scan.end).trim();
                value = shorten(rawValue);
                i = scan.next;
            } else if (src[i] === ";") {
                i++;
            }
            const field = { name, value, rawValue, doc, isStatic };
            (isStatic ? members.staticFields : members.fields).push(field);
        }
    }
    return members;
}

function decodeStringLiteral(raw) {
    if (!raw) return "";
    const inner = raw.slice(1, raw.length > 1 && raw[raw.length - 1] === raw[0] ? -1 : undefined);
    return inner.replace(/\\(['"`\\])/g, "$1");
}

function readRawExpression(text, start) {
    let depth = 0;
    let i = start;
    while (i < text.length) {
        const ch = text[i];
        if (ch === '"' || ch === "'" || ch === "`") {
            i = skipQuoted(text, i);
            continue;
        }
        if (ch === "(" || ch === "[" || ch === "{") depth++;
        else if (ch === ")" || ch === "]" || ch === "}") {
            if (depth === 0) break;
            depth--;
        } else if (depth === 0 && (ch === "," || ch === "\n")) break;
        i++;
    }
    return { value: text.slice(start, i).trim(), next: i };
}

function skipLiteralTrivia(text, i) {
    while (i < text.length) {
        if (/\s/.test(text[i])) {
            i++;
            continue;
        }
        if (text[i] === "/" && text[i + 1] === "/") {
            i = skipLineComment(text, i);
            continue;
        }
        if (text[i] === "/" && text[i + 1] === "*") {
            i = skipBlockComment(text, i);
            continue;
        }
        break;
    }
    return i;
}

function parseLiteralAt(text, start) {
    const i = skipLiteralTrivia(text, start);
    const ch = text[i];
    if (ch === undefined) return { value: undefined, next: i };
    if (ch === "{") return parseObjectLiteral(text, i);
    if (ch === "[") return parseArrayLiteral(text, i);
    if (ch === '"' || ch === "'" || ch === "`") {
        const end = skipQuoted(text, i);
        return { value: decodeStringLiteral(text.slice(i, end)), next: end };
    }
    if (ch === "-" || ch === "." || /[0-9]/.test(ch)) {
        const numberMatch = /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(text.slice(i));
        if (numberMatch) return { value: Number(numberMatch[0]), next: i + numberMatch[0].length };
    }
    if (isIdentStart(ch)) {
        const word = readWord(text, i);
        const after = skipLiteralTrivia(text, i + word.length);
        if (word === "true") return { value: true, next: after };
        if (word === "false") return { value: false, next: after };
        if (word === "null") return { value: null, next: after };
        if (word === "undefined") return { value: undefined, next: after };
        return readRawExpression(text, i);
    }
    return { value: undefined, next: i + 1 };
}

function parseObjectLiteral(text, start) {
    const obj = {};
    let i = skipLiteralTrivia(text, start + 1);
    let guard = 0;
    while (i < text.length && guard++ < 5000) {
        if (text[i] === "}") return { value: obj, next: i + 1 };
        if (text[i] === ",") {
            i = skipLiteralTrivia(text, i + 1);
            continue;
        }
        let key = "";
        if (text[i] === '"' || text[i] === "'" || text[i] === "`") {
            const end = skipQuoted(text, i);
            key = decodeStringLiteral(text.slice(i, end));
            i = skipLiteralTrivia(text, end);
        } else if (isIdentStart(text[i]) || text[i] === "#") {
            key = readWord(text, i);
            i = skipLiteralTrivia(text, i + key.length);
        } else if (/[0-9]/.test(text[i])) {
            const match = /^\d+/.exec(text.slice(i));
            key = match[0];
            i = skipLiteralTrivia(text, i + key.length);
        } else if (text[i] === "[") {
            const close = findMatching(text, i);
            key = text.slice(i, close + 1);
            i = skipLiteralTrivia(text, close + 1);
        } else {
            i++;
            continue;
        }
        if (text[i] === ":") {
            const parsed = parseLiteralAt(text, i + 1);
            obj[key] = parsed.value;
            i = skipLiteralTrivia(text, parsed.next);
        } else if (text[i] === "(") {
            const closeParen = findMatching(text, i);
            let after = skipLiteralTrivia(text, closeParen + 1);
            if (text[after] === "{") after = findMatching(text, after) + 1;
            obj[key] = "[method]";
            i = skipLiteralTrivia(text, after);
        } else if (text[i] === "{") {
            i = findMatching(text, i) + 1;
        } else {
            obj[key] = key;
        }
        if (text[i] === ",") i = skipLiteralTrivia(text, i + 1);
    }
    return { value: obj, next: i };
}

function parseArrayLiteral(text, start) {
    const arr = [];
    let i = skipLiteralTrivia(text, start + 1);
    let guard = 0;
    while (i < text.length && guard++ < 2000) {
        if (text[i] === "]") return { value: arr, next: i + 1 };
        if (text[i] === ",") {
            i = skipLiteralTrivia(text, i + 1);
            continue;
        }
        const parsed = parseLiteralAt(text, i);
        arr.push(parsed.value);
        i = skipLiteralTrivia(text, parsed.next);
        if (text[i] === ",") i = skipLiteralTrivia(text, i + 1);
    }
    return { value: arr, next: i };
}

function parseLiteral(text) {
    if (typeof text !== "string") return undefined;
    return parseLiteralAt(text, 0).value;
}

function parseClassDeclaration(src, pos, flags, jsdocs) {
    pos = skipCommentsAndWhitespace(src, pos);
    let name = "";
    if (src[pos] === "{") {
        name = "(anonymous class)";
    } else if (isIdentStart(src[pos])) {
        name = readWord(src, pos);
        pos = skipCommentsAndWhitespace(src, pos + name.length);
    } else {
        return null;
    }
    let extendsName = "";
    if (src.startsWith("extends", pos) && !isIdentPart(src[pos + 7])) {
        pos = skipCommentsAndWhitespace(src, pos + 7);
        const extStart = pos;
        while (pos < src.length && src[pos] !== "{") pos++;
        extendsName = src.slice(extStart, pos).replace(/\s+/g, " ").trim();
    }
    while (pos < src.length && src[pos] !== "{") pos++;
    if (src[pos] !== "{") return null;
    const bodyEnd = findMatching(src, pos);
    let doc = findDocBefore(src, jsdocs, flags.declStart ?? flags.keywordStart);
    if (!doc || !doc.autodoc) {
        const autodocEntry = jsdocs.find(
            (entry) => entry.doc && entry.doc.autodoc && entry.doc.autodoc.className === name
        );
        if (autodocEntry && (!doc || !doc.description)) doc = autodocEntry.doc;
    }
    const members = parseClassBody(src, pos + 1, bodyEnd, jsdocs);
    const classInfo = {
        name,
        extends: extendsName || doc?.tags?.find((tag) => tag.name === "extends")?.text || "",
        description: doc?.description || "",
        autodoc: doc?.autodoc || null,
        doc: doc || null,
        isExport: !!flags.isExport,
        isDefault: !!flags.isDefault,
        members
    };
    return { classInfo, next: bodyEnd + 1 };
}

function skipImport(src, pos) {
    let depth = 0;
    let i = pos;
    while (i < src.length) {
        const ch = src[i];
        if (ch === '"' || ch === "'" || ch === "`") {
            i = skipQuoted(src, i);
            continue;
        }
        if (ch === "{") depth++;
        else if (ch === "}") depth--;
        else if (depth <= 0 && (ch === ";" || ch === "\n")) {
            if (ch === "\n") {
                const next = skipCommentsAndWhitespace(src, i + 1);
                if (src.startsWith("from", next) || src[next] === ",") {
                    i++;
                    continue;
                }
            }
            return ch === ";" ? i + 1 : i;
        }
        i++;
    }
    return i;
}

function functionParamsFromValue(value) {
    let match = /^(?:async\s+)?function\s*[\w$]*\s*\(([^)]*)\)/.exec(value);
    if (match) return match[1];
    match = /^(?:async\s+)?\(([^)]*)\)\s*=>/.exec(value);
    if (match) return match[1];
    match = /^(?:async\s+)?([A-Za-z_$][\w$]*)\s*=>/.exec(value);
    if (match) return match[1];
    return null;
}

function isArrowOrFunction(value) {
    return functionParamsFromValue(value) !== null;
}

/**
 * Parses a JavaScript source file into classes, functions, and variables.
 * @param {string} src Module source text.
 * @returns {{description: string, tags: Array, classes: Array, functions: Array, variables: Array}}
 */
export function analyzeSource(src) {
    const jsdocs = collectJSDoc(src);
    const analysis = {
        source: src,
        description: "",
        title: "",
        tags: [],
        docTags: [],
        imports: parseImports(src),
        classes: [],
        functions: [],
        variables: [],
        preview: "",
        previewUrl: "",
        previewPath: "",
        previewHeight: ""
    };
    const previewParts = jsdocs.map((entry) => entry.doc.preview).filter(Boolean);
    const previewUrls = jsdocs.map((entry) => entry.doc.previewUrl).filter(Boolean);
    const previewPaths = jsdocs.map((entry) => entry.doc.previewPath).filter(Boolean);
    const previewHeights = jsdocs.map((entry) => entry.doc.previewHeight).filter(Boolean);
    const lineTags = [];
    let lineDescription = "";
    let lineTitle = "";
    const linePreviewRe = /^\s*\/\/\s*@([\w-]+)\b(.*)$/gm;
    let linePreviewMatch;
    while ((linePreviewMatch = linePreviewRe.exec(src))) {
        const tagName = linePreviewMatch[1];
        const value = linePreviewMatch[2].trim();
        if (!value) continue;
        if (tagName === "preview") previewParts.push(value);
        else if (tagName === "preview-url") previewUrls.push(value);
        else if (tagName === "preview-path") previewPaths.push(value);
        else if (tagName === "preview-height") previewHeights.push(value);
        else if (["description", "desc", "summary"].includes(tagName)) lineDescription = value;
        else if (tagName === "title") lineTitle = value;
        else if (["since", "deprecated", "author", "see", "link"].includes(tagName)) {
            lineTags.push({ name: tagName === "link" ? "see" : tagName, text: value });
        }
    }
    analysis.preview = previewParts.join("\n").trim();
    analysis.previewUrl = previewUrls.length ? previewUrls[previewUrls.length - 1] : "";
    analysis.previewPath = previewPaths.length ? previewPaths[previewPaths.length - 1] : "";
    analysis.previewHeight = previewHeights.length ? previewHeights[previewHeights.length - 1] : "";
    const moduleDoc = jsdocs.find((entry) => entry.doc.hasModule);
    const firstDoc = jsdocs[0];
    let chosenDoc = null;
    if (moduleDoc) chosenDoc = moduleDoc.doc;
    else if (firstDoc && src.slice(0, firstDoc.start).trim() === "") chosenDoc = firstDoc.doc;
    if (chosenDoc) {
        analysis.description = chosenDoc.description || "";
        analysis.title = chosenDoc.title || "";
        analysis.tags = chosenDoc.tags || [];
        analysis.docTags = collectDocTags(chosenDoc);
    }
    if (lineDescription) analysis.description = lineDescription;
    if (lineTitle) analysis.title = lineTitle;
    if (lineTags.length) analysis.docTags = analysis.docTags.concat(lineTags);

    let i = 0;
    let isExport = false;
    let isDefault = false;
    let isAsync = false;
    let pendingStart = null;

    const resetFlags = () => {
        isExport = false;
        isDefault = false;
        isAsync = false;
        pendingStart = null;
    };

    while (i < src.length) {
        const ch = src[i];
        if (ch === "/" && src[i + 1] === "/") {
            i = skipLineComment(src, i);
            continue;
        }
        if (ch === "/" && src[i + 1] === "*") {
            i = skipBlockComment(src, i);
            continue;
        }
        if (ch === '"' || ch === "'" || ch === "`") {
            i = skipQuoted(src, i);
            continue;
        }
        if (/\s/.test(ch)) {
            i++;
            continue;
        }
        if (!isIdentStart(ch)) {
            i++;
            if (ch === ";") resetFlags();
            continue;
        }

        const wordStart = i;
        const word = readWord(src, i);
        const after = skipCommentsAndWhitespace(src, i + word.length);

        if (word === "export") {
            isExport = true;
            if (pendingStart === null) pendingStart = wordStart;
            i = after;
            continue;
        }
        if (word === "default" && isExport) {
            isDefault = true;
            i = after;
            continue;
        }
        if (word === "async" && (src.startsWith("function", after) && !isIdentPart(src[after + 8]) || src.startsWith("class", after) && !isIdentPart(src[after + 5]))) {
            isAsync = true;
            if (pendingStart === null) pendingStart = wordStart;
            i = after;
            continue;
        }
        if (word === "import") {
            i = skipImport(src, after);
            resetFlags();
            continue;
        }
        if (word === "class") {
            const parsed = parseClassDeclaration(src, after, {
                isExport,
                isDefault,
                isAsync,
                declStart: pendingStart ?? wordStart,
                keywordStart: wordStart
            }, jsdocs);
            if (parsed) {
                analysis.classes.push(parsed.classInfo);
                i = parsed.next;
            } else {
                i = after;
            }
            resetFlags();
            continue;
        }
        if (word === "function") {
            const doc = findDocBefore(src, jsdocs, pendingStart ?? wordStart);
            let pos = skipCommentsAndWhitespace(src, after);
            if (src[pos] === "*") pos = skipCommentsAndWhitespace(src, pos + 1);
            let fnName = "";
            if (isIdentStart(src[pos])) {
                fnName = readWord(src, pos);
                pos = skipCommentsAndWhitespace(src, pos + fnName.length);
            }
            if (src[pos] === "(") {
                const close = findMatching(src, pos);
                const params = parseParams(src.slice(pos + 1, close), doc?.params || []);
                pos = skipCommentsAndWhitespace(src, close + 1);
                let body = "";
                if (src[pos] === "{") {
                    const bodyEnd = findMatching(src, pos);
                    body = src.slice(pos + 1, bodyEnd);
                    pos = bodyEnd + 1;
                } else if (src[pos] === ";") pos += 1;
                analysis.functions.push({
                    name: fnName || "(anonymous function)",
                    params,
                    doc,
                    body,
                    isExport,
                    isAsync,
                    signature: buildSignature(fnName || "(anonymous)", params, { isAsync })
                });
                i = pos;
            } else {
                i = pos;
            }
            resetFlags();
            continue;
        }
        if (word === "const" || word === "let" || word === "var") {
            const doc = findDocBefore(src, jsdocs, pendingStart ?? wordStart);
            let pos = skipCommentsAndWhitespace(src, after);
            let varName = "";
            if (src[pos] === "{" || src[pos] === "[") {
                const close = findMatching(src, pos);
                varName = src.slice(pos, close + 1).replace(/\s+/g, " ");
                pos = skipCommentsAndWhitespace(src, close + 1);
            } else if (isIdentStart(src[pos])) {
                varName = readWord(src, pos);
                pos = skipCommentsAndWhitespace(src, pos + varName.length);
            } else {
                i = pos;
                resetFlags();
                continue;
            }
            if (src[pos] === "=") {
                const scan = scanValue(src, pos + 1, src.length);
                const value = src.slice(pos + 1, scan.end).trim();
                pos = scan.next;
                if (isArrowOrFunction(value)) {
                    const paramStr = functionParamsFromValue(value) || "";
                    const params = parseParams(paramStr, doc?.params || []);
                    const isAsyncFn = /^async\b/.test(value);
                    analysis.functions.push({
                        name: varName,
                        params,
                        doc,
                        isExport,
                        isAsync: isAsyncFn,
                        signature: buildSignature(varName, params, { isAsync: isAsyncFn })
                    });
                } else {
                    analysis.variables.push({ name: varName, value: shorten(value), doc, isExport });
                }
                i = pos;
            } else {
                if (src[pos] === ";") pos++;
                analysis.variables.push({ name: varName, value: "", doc, isExport });
                i = pos;
            }
            resetFlags();
            continue;
        }
        if (isExport && isDefault) {
            const doc = findDocBefore(src, jsdocs, pendingStart ?? wordStart);
            const scan = scanValue(src, wordStart, src.length);
            analysis.variables.push({
                name: "default",
                value: shorten(src.slice(wordStart, scan.end)),
                doc,
                isExport: true
            });
            i = scan.next;
            resetFlags();
            continue;
        }

        i = after;
        if (!["export", "default", "async"].includes(word)) resetFlags();
    }

    const definedTags = new Map();
    const defineRegex = /customElements\s*\.\s*define\s*\(\s*["'`]([^"'`]+)["'`]\s*,\s*([A-Za-z_$][\w$]*)\s*\)/g;
    let defineMatch;
    while ((defineMatch = defineRegex.exec(src))) {
        definedTags.set(defineMatch[2], defineMatch[1]);
    }
    for (const cls of analysis.classes) {
        cls.tag = detectComponentTag(cls) || definedTags.get(cls.name) || "";
        cls.isComponent = !!cls.tag;
    }
    if (analysis.classes.length === 1 && !analysis.classes[0].description && analysis.description) {
        analysis.classes[0].description = analysis.description;
    }

    return analysis;
}

function escapeHTML(value) {
    return String(value == null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function formatReturns(returns) {
    if (!returns) return "";
    const type = returns.type ? `{${returns.type}}` : "";
    return [type, returns.description].filter(Boolean).join(" ").trim();
}

function normalizeParam(param) {
    const parts = [];
    if (param.type) parts.push(`{${param.type}}`);
    if (param.optional) parts.push("optional");
    if (param.default) parts.push(`(default: ${param.default})`);
    if (param.description) parts.push(param.description);
    return {
        name: escapeHTML(param.name || ""),
        label: escapeHTML(param.label || param.name || ""),
        type: escapeHTML(param.type || ""),
        optionalText: param.optional ? "optional" : "",
        defaultText: escapeHTML(param.default ? `(default: ${param.default})` : ""),
        description: escapeHTML(param.description || ""),
        metaText: parts.length ? " " + escapeHTML(parts.join(" ")) : ""
    };
}

function inferReturnType(member) {
    if (!member || !member.body || member.kind === "constructor") return null;
    const cleaned = member.body.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ");
    const types = [];
    let sawValue = false;
    const re = /\breturn\b\s*([^;\n}]*)/g;
    let match;
    while ((match = re.exec(cleaned))) {
        const expr = match[1].trim().replace(/^await\s+/, "");
        if (!expr) continue;
        sawValue = true;
        let type = "";
        if (/^(true|false)$/.test(expr)) type = "boolean";
        else if (/^-?\d/.test(expr)) type = "number";
        else if (/^["'`]/.test(expr)) type = "string";
        else if (/^\[/.test(expr)) type = "array";
        else if (/^\{/.test(expr)) type = "object";
        else if (/^new\s+([A-Za-z_$][\w$]*)/.test(expr)) type = expr.match(/^new\s+([A-Za-z_$][\w$]*)/)[1];
        else if (/^(null|undefined)$/.test(expr)) type = "null";
        else if (/^this\.getAttribute\b/.test(expr)) type = "string";
        else if (/^this\.hasAttribute\b/.test(expr)) type = "boolean";
        else if (/^this\.(querySelector|closest)\b/.test(expr)) type = "HTMLElement | null";
        else if (/^this\b/.test(expr)) type = "this";
        else type = "value";
        if (type && !types.includes(type)) types.push(type);
    }
    if (!sawValue) return { type: "void", description: "", inferred: true };
    return { type: types.join(" | "), description: "", inferred: true };
}

function collectDocTags(doc) {
    if (!doc) return [];
    const items = [];
    if (doc.title) items.push({ name: "title", text: doc.title });
    if (doc.deprecated) items.push({ name: "deprecated", text: doc.deprecated });
    if (doc.since) items.push({ name: "since", text: doc.since });
    if (doc.author) items.push({ name: "author", text: doc.author });
    for (const link of doc.see || []) items.push({ name: "see", text: link });
    for (const tag of doc.tags || []) {
        if (tag.name === "extends") continue;
        items.push(tag);
    }
    return items;
}

function formatDocTagsText(doc) {
    return collectDocTags(doc)
        .map((tag) => `@${tag.name}${tag.text ? " " + tag.text : ""}`)
        .join(" · ");
}

function buildTagsHtmlFromItems(items) {
    const list = (items || []).filter(Boolean);
    if (!list.length) return "";
    return (
        '<div class="doc-tags">' +
        list
            .map(
                (tag) =>
                    `<span class="doc-tag"><strong>@${escapeHTML(tag.name)}</strong>${
                        tag.text ? " " + escapeHTML(tag.text) : ""
                    }</span>`
            )
            .join("") +
        "</div>"
    );
}

function buildTagsHtml(doc) {
    return buildTagsHtmlFromItems(collectDocTags(doc));
}

function memberToItem(member) {
    const doc = member.doc || {};
    const returns = member.kind === "constructor" ? null : doc.returns || inferReturnType(member);
    const returnsText = returns
        ? "Returns: " + formatReturns(returns) + (returns.inferred ? " (inferred)" : "")
        : "";
    return {
        signature: escapeHTML(member.signature || member.name || ""),
        description: escapeHTML(doc.description || ""),
        tagsText: escapeHTML(formatDocTagsText(doc)),
        returnsText: escapeHTML(returnsText),
        example: escapeHTML(doc.example || ""),
        params: (member.params || []).map(normalizeParam)
    };
}

function fieldToItem(field) {
    const doc = field.doc || {};
    return {
        signature: escapeHTML(field.name + (field.value ? " = " + field.value : "")),
        description: escapeHTML(doc.description || ""),
        tagsText: escapeHTML(formatDocTagsText(doc)),
        returnsText: "",
        example: "",
        params: []
    };
}

function variableToItem(variable) {
    const doc = variable.doc || {};
    return {
        signature: escapeHTML(variable.name + (variable.value ? " = " + variable.value : "")),
        description: escapeHTML(doc.description || ""),
        tagsText: escapeHTML(formatDocTagsText(doc)),
        returnsText: "",
        example: "",
        params: []
    };
}

function detectComponentTag(cls) {
    const tagField = cls.members.staticFields.find((field) => field.name === "tag");
    if (!tagField) return "";
    const parsed = parseLiteral(tagField.rawValue || "");
    if (typeof parsed === "string") return parsed;
    const match = /^["'`]([^"'`]+)["'`]/.exec((tagField.rawValue || "").trim());
    return match ? match[1] : "";
}

function formatDefaultValue(value) {
    if (value === undefined) return "—";
    if (value === null) return "null";
    if (typeof value === "string") return value === "" ? '""' : value;
    if (typeof value === "object") return shorten(JSON.stringify(value), 60);
    return String(value);
}

function extractObservedNames(cls) {
    const names = new Set();
    const accessors = [...cls.members.staticGetters, ...cls.members.staticMethods];
    for (const accessor of accessors) {
        if (!["observed", "observedAttributes", "observedProperties"].includes(accessor.name)) continue;
        if (!accessor.body) continue;
        const trimmed = accessor.body.trim();
        const returnMatch = /^return\s+([\s\S]*?);?$/.exec(trimmed);
        const parsed = parseLiteral(returnMatch ? returnMatch[1].trim() : trimmed);
        if (Array.isArray(parsed)) {
            for (const item of parsed) if (typeof item === "string") names.add(item);
        } else if (parsed && typeof parsed === "object") {
            for (const value of Object.values(parsed)) {
                if (Array.isArray(value)) {
                    for (const item of value) if (typeof item === "string") names.add(item);
                }
            }
        }
    }
    return names;
}

function getStaticConfig(cls) {
    const field = cls.members.staticFields.find((entry) => entry.name === "config");
    if (field?.rawValue) {
        const parsed = parseLiteral(field.rawValue);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
    }
    const getter = cls.members.staticGetters.find((entry) => entry.name === "config");
    if (getter?.body) {
        const returnMatch = /^return\s+([\s\S]*?);?$/.exec(getter.body.trim());
        if (returnMatch) {
            const parsed = parseLiteral(returnMatch[1].trim());
            if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
        }
    }
    return null;
}

function inferTypeFromDefault(value) {
    if (Array.isArray(value)) return "array";
    if (value === null) return "null";
    const type = typeof value;
    if (type === "number") return Number.isInteger(value) ? "int" : "number";
    if (type === "boolean") return "boolean";
    if (type === "string") return "string";
    if (type === "object") return "object";
    return "";
}

function formatNativeConfig(value) {
    const entries = Array.isArray(value) ? value : [value];
    return entries
        .map((entry) => {
            if (!entry || typeof entry !== "object") return String(entry);
            const tag = entry.tag || "input";
            const attrs = entry.attrs || entry.attributes || {};
            const parts = Object.entries(attrs)
                .filter(([, val]) => val !== false && val != null)
                .map(([key, val]) => (val === true ? `[${key}]` : `[${key}="${val}"]`))
                .join("");
            return (entry.ref ? `${entry.ref}: ` : "") + tag + parts;
        })
        .join(" + ");
}

function formatConfigValue(name, value) {
    if (value === undefined) return "";
    if (name === "native") return formatNativeConfig(value);
    if (value === null) return "null";
    if (typeof value === "string") return value;
    if (typeof value === "number" || typeof value === "boolean") return String(value);
    if (typeof value === "function") return "function";
    if (Array.isArray(value)) {
        return value.map((item) => (item && typeof item === "object" ? JSON.stringify(item) : String(item))).join(", ");
    }
    if (typeof value === "object") return shorten(JSON.stringify(value), 140);
    return String(value);
}

function readComponentConfig(cls) {
    const config = getStaticConfig(cls);
    const props = {};
    const meta = [];
    if (!config) return { props, meta };
    const hasProperties = config.properties && typeof config.properties === "object" && !Array.isArray(config.properties);
    const propertySource = hasProperties ? config.properties : config;
    const topLevelKeys = new Set([
        "properties",
        "name",
        "tag",
        "template",
        "validation",
        "format",
        "shadow",
        "closed",
        "emitter",
        "nativeProxy",
        "vdom",
        "useVirtualDom",
        "renderable",
        "debug",
        "native"
    ]);
    for (const [name, entry] of Object.entries(propertySource)) {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
        if (!hasProperties && topLevelKeys.has(name)) continue;
        const isPropertyDef = hasProperties
            ? true
            : ["type", "default", "linked", "route", "unit", "allowed", "values", "options", "set", "alias", "axis", "min", "max", "step", "description"].some(
                  (key) => key in entry
              );
        if (isPropertyDef) props[name] = entry;
    }
    for (const [name, value] of Object.entries(config)) {
        if (name === "properties") continue;
        if (Object.prototype.hasOwnProperty.call(props, name)) continue;
        const text = formatConfigValue(name, value);
        if (text !== "") meta.push({ name, value: text });
    }
    return { props, meta };
}

export function extractComponentAttributes(cls, inherited = []) {
    const attributes = new Map();
    const { props } = readComponentConfig(cls);
    const observedNames = extractObservedNames(cls);
    for (const [name, entry] of Object.entries(props)) {
        const constraints = [];
        if (entry.linked === true) constraints.push("linked to property");
        else if (typeof entry.linked === "string") constraints.push("linked: " + entry.linked);
        else if (entry.linked === false) constraints.push("attribute only");
        if (entry.route) constraints.push("route: " + entry.route);
        if (entry.alias) constraints.push("alias: " + entry.alias);
        if (entry.axis) constraints.push("axis: " + entry.axis);
        if (entry.unit) constraints.push("unit: " + entry.unit);
        if (Array.isArray(entry.allowed)) constraints.push("allowed: " + entry.allowed.join(", "));
        if (Array.isArray(entry.values)) constraints.push("values: " + entry.values.join(", "));
        if (Array.isArray(entry.set)) constraints.push("set: " + entry.set.join(", "));
        if (Array.isArray(entry.options)) {
            constraints.push(
                "options: " +
                    entry.options
                        .map((option) =>
                            option && typeof option === "object"
                                ? option.value ?? option.label ?? JSON.stringify(option)
                                : String(option)
                        )
                        .join(", ")
            );
        }
        if (entry.min !== undefined) constraints.push("min: " + entry.min);
        if (entry.max !== undefined) constraints.push("max: " + entry.max);
        if (entry.step !== undefined) constraints.push("step: " + entry.step);
        const isObserved = observedNames.has(name);
        const isLinked = entry.linked === true || typeof entry.linked === "string";
        let preview;
        if ((isLinked || isObserved) && entry.default !== undefined && entry.default !== null && entry.default !== "") {
            if (entry.type === "exists") {
                preview = entry.default === true ? null : undefined;
            } else if (typeof entry.default === "object") {
                preview = JSON.stringify(entry.default);
            } else {
                preview = String(entry.default);
            }
        }
        attributes.set(name, {
            name,
            type: entry.type || inferTypeFromDefault(entry.default) || "any",
            default: formatDefaultValue(entry.default),
            constraints: constraints.join(" · "),
            description: typeof entry.description === "string" ? entry.description : "",
            preview
        });
    }
    for (const name of observedNames) {
        if (!attributes.has(name)) {
            attributes.set(name, {
                name,
                type: "attribute",
                default: "—",
                constraints: "",
                description: "Observed attribute.",
                preview: undefined
            });
        }
    }
    const documentedList = [
        ...(cls.doc?.attributes || []),
        ...(cls.autodoc?.attributes || [])
    ];
    for (const documented of documentedList) {
        if (!documented.name) continue;
        const existing = attributes.get(documented.name);
        if (existing) {
            if (!existing.description || existing.description === "Observed attribute.") {
                existing.description = documented.description;
            }
            if (existing.type === "attribute" && documented.type) existing.type = documented.type;
            if (!existing.type && documented.type) existing.type = documented.type;
        } else {
            attributes.set(documented.name, {
                name: documented.name,
                type: documented.type || "attribute",
                default: "—",
                constraints: "",
                description: documented.description,
                preview: undefined
            });
        }
    }
    const merged = new Map();
    for (const attribute of inherited || []) {
        const copy = { ...attribute };
        const source = copy.inheritedFrom || "";
        if (source) copy.constraints = [copy.constraints, "inherited from " + source].filter(Boolean).join(" · ");
        merged.set(copy.name, copy);
    }
    for (const [name, attribute] of attributes) {
        const parent = merged.get(name);
        if (parent) {
            if (!attribute.description) attribute.description = parent.description;
            if (!attribute.type || attribute.type === "any") attribute.type = parent.type;
            if ((!attribute.default || attribute.default === "—") && parent.default) attribute.default = parent.default;
        }
        merged.set(name, attribute);
    }
    return Array.from(merged.values()).sort((a, b) => a.name.localeCompare(b.name));
}

function parseAttributeList(text) {
    const pairs = [];
    const attrRe = /([^\s=/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
    let attrMatch;
    while ((attrMatch = attrRe.exec(text))) {
        const name = attrMatch[1];
        const value =
            attrMatch[2] !== undefined
                ? attrMatch[2]
                : attrMatch[3] !== undefined
                  ? attrMatch[3]
                  : attrMatch[4] !== undefined
                    ? attrMatch[4]
                    : null;
        pairs.push([name, value]);
    }
    return pairs;
}

function parseAttributeText(text) {
    let source = String(text || "").trim();
    if (!source) return [];
    const tagMatch = /<[A-Za-z][^>]*>/.exec(source);
    if (tagMatch) source = tagMatch[0].replace(/^<[^\s>]+/, "").replace(/\/?>$/, "");
    return parseAttributeList(source);
}

function parsePreviewElementPairs(text, tag = "") {
    const source = String(text || "").trim();
    if (!source) return [];
    const elements = [];
    const tagRegex = /<([A-Za-z][\w-]*)([^>]*)>/g;
    let match;
    while ((match = tagRegex.exec(source))) {
        if (tag && match[1].toLowerCase() !== tag.toLowerCase()) continue;
        const attrs = match[2].replace(/\/?\s*$/, "");
        elements.push(parseAttributeList(attrs));
    }
    if (elements.length) return elements;
    const fallback = parseAttributeText(source);
    return fallback.length ? [fallback] : [];
}

function extractElementMarkup(text, tag) {
    const source = String(text || "");
    if (!tag || !source) return "";
    const escaped = escapeRegExp(tag);
    const openRe = new RegExp(`<${escaped}(?=[\\s/>])[^>]*>`, "gi");
    const combinedRe = new RegExp(`<${escaped}(?=[\\s/>])[^>]*>|</${escaped}\\s*>`, "gi");
    const results = [];
    let match;
    while ((match = openRe.exec(source))) {
        const start = match.index;
        const openTag = match[0];
        if (/\/>\s*$/.test(openTag)) {
            results.push(openTag.trim());
            continue;
        }
        let depth = 1;
        let end = source.length;
        combinedRe.lastIndex = openRe.lastIndex;
        let token;
        while ((token = combinedRe.exec(source))) {
            if (token[0].startsWith("</")) {
                depth--;
                if (depth === 0) {
                    end = token.index + token[0].length;
                    break;
                }
            } else if (!/\/>\s*$/.test(token[0])) {
                depth++;
            }
        }
        results.push(source.slice(start, end).trim());
        openRe.lastIndex = end;
    }
    return results.filter(Boolean).join(" ");
}

function parseExampleAttributes(example, tag) {
    if (!example || !tag) return [];
    const escapedTag = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = new RegExp(`<${escapedTag}\\b([^>]*)>`, "i").exec(example);
    if (!match) return [];
    return parseAttributeList(match[1]);
}

function normalizePathSegments(value) {
    const out = [];
    for (const part of String(value || "").replace(/\\/g, "/").split("/")) {
        if (!part || part === ".") continue;
        if (part === "..") {
            out.pop();
            continue;
        }
        out.push(part);
    }
    return out.join("/");
}

export function resolveRelativePath(fromFile, specifier) {
    const value = String(specifier || "").trim();
    if (!value) return "";
    if (/^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith("//")) return "";
    let rel = value.replace(/\\/g, "/");
    if (rel.startsWith("juice/")) rel = rel.slice(6);
    if (rel.startsWith("/")) return normalizePathSegments(rel);
    const slash = fromFile.lastIndexOf("/");
    const dir = slash > -1 ? fromFile.slice(0, slash) : "";
    return normalizePathSegments(dir ? dir + "/" + rel : rel);
}

export function parseImports(src) {
    const imports = [];
    const statementRe = /(?:^|[\n;])\s*import\s+([\s\S]*?)\s+from\s*["']([^"']+)["']/g;
    let match;
    while ((match = statementRe.exec(src))) {
        const clause = match[1].trim();
        const source = match[2];
        const namedMatch = /\{([\s\S]*?)\}/.exec(clause);
        if (namedMatch) {
            for (const part of namedMatch[1].split(",")) {
                const item = part.trim();
                if (!item || item.startsWith("type ")) continue;
                const asMatch = /^([\w$]+)\s+as\s+([\w$]+)$/.exec(item);
                if (asMatch) imports.push({ local: asMatch[2], imported: asMatch[1], source });
                else if (/^[\w$]+$/.test(item)) imports.push({ local: item, imported: item, source });
            }
        }
        const nsMatch = /\*\s+as\s+([\w$]+)/.exec(clause);
        if (nsMatch) imports.push({ local: nsMatch[1], imported: "*", source });
        const beforeNamed = clause
            .split("{")[0]
            .replace(/\*\s+as\s+[\w$]+\s*,?/, "")
            .replace(/,/g, " ")
            .trim();
        const defaultMatch = /^([\w$]+)/.exec(beforeNamed);
        if (defaultMatch) imports.push({ local: defaultMatch[1], imported: "default", source });
    }
    return imports;
}

function resolvePreviewTarget(raw, filePath = "") {
    const value = String(raw || "").trim();
    if (!value) return "";
    if (/^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith("//")) return value;
    let rel = value.replace(/\\/g, "/");
    if (rel.startsWith("juice/")) rel = rel.slice(6);
    if (rel.startsWith("/")) return normalizePathSegments(rel);
    const slash = filePath.lastIndexOf("/");
    const dir = slash > -1 ? filePath.slice(0, slash) : "";
    return normalizePathSegments(dir ? dir + "/" + rel : rel);
}

function escapeRegExp(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function cssVarPatternToRegExp(pattern) {
    return new RegExp("^" + String(pattern).split("*").map(escapeRegExp).join(".*") + "$");
}

/**
 * Builds the list of CSS variables that can change a form component's appearance.
 * @param {Object} cls Parsed class metadata.
 * @param {string} source Module source text.
 * @returns {Array<{name: string, description: string}>}
 */
export function getFormComponentCssVariables(cls, source = "") {
    const meta = cls && cls.tag ? FORM_COMPONENT_META[cls.tag] : null;
    if (!meta) return [];
    const autodocList = (cls.autodoc || cls.doc?.autodoc || {}).cssVariables || [];
    const docExact = new Map();
    const metaExact = new Map();
    const docPatterns = [];
    const metaPatterns = [];
    const addEntry = (entry, exact, patterns) => {
        const name = entry && entry.name ? String(entry.name) : "";
        if (!name) return;
        const description = entry.description || "";
        if (name.includes("*")) patterns.push({ pattern: name, description });
        else exact.set(name, description);
    };
    for (const entry of autodocList) addEntry(entry, docExact, docPatterns);
    for (const [name, description] of Object.entries(meta.cssVariables || {})) {
        addEntry({ name, description }, metaExact, metaPatterns);
    }
    const names = new Set([...metaExact.keys(), ...docExact.keys()]);
    if (source && meta.sourceVars !== false) {
        const varRe = /var\(\s*(--[a-zA-Z0-9_-]+)\s*,/g;
        let match;
        while ((match = varRe.exec(source))) {
            const name = match[1];
            if (INTERNAL_CSS_VARIABLES.has(name)) continue;
            names.add(name);
        }
    }
    const resolvePattern = (patterns, name) => {
        const sorted = patterns.slice().sort((a, b) => b.pattern.length - a.pattern.length);
        for (const item of sorted) {
            if (cssVarPatternToRegExp(item.pattern).test(name)) return item.description;
        }
        return "";
    };
    return Array.from(names)
        .sort((a, b) => a.localeCompare(b))
        .map((name) => {
            let description = metaExact.has(name) ? metaExact.get(name) : "";
            if (!description && docExact.has(name)) description = docExact.get(name);
            if (!description) description = resolvePattern(metaPatterns, name);
            if (!description) description = resolvePattern(docPatterns, name);
            if (!description) description = GLOBAL_CSS_VAR_DESCRIPTIONS[name] || "";
            return { name, description };
        });
}

function inlineCodeHtml(text) {
    return escapeHTML(text).replace(/`([^`]+)`/g, "<code>$1</code>");
}

function buildValueFormatsHtml(meta) {
    if (!meta || (!meta.valueInput && !meta.valueOutput)) return "";
    return (
        '<div class="component-formats">' +
        '<div class="component-format-card"><span class="component-label">Value input format</span><p class="component-format-text">' +
        inlineCodeHtml(meta.valueInput || "None.") +
        '</p></div>' +
        '<div class="component-format-card"><span class="component-label">Value output format</span><p class="component-format-text">' +
        inlineCodeHtml(meta.valueOutput || "None.") +
        "</p></div></div>"
    );
}

function buildCssVariableListHtml(variables) {
    return (
        '<ul class="css-variable-list">' +
        variables
            .map(
                (variable) =>
                    `<li class="css-variable"><code>${escapeHTML(variable.name)}</code>${
                        variable.description
                            ? `<span class="css-variable-description">${inlineCodeHtml(variable.description)}</span>`
                            : ""
                    }</li>`
            )
            .join("") +
        "</ul>"
    );
}

const KIND_ICONS = {
    component: "docs/assets/images/juice-component.svg",
    class: "docs/assets/images/juice-class.svg",
    variable: "docs/assets/images/juice-variable.svg"
};

/**
 * Builds an icon image tag for a documented kind.
 * @param {"component"|"class"|"variable"} kind Icon kind.
 * @param {string} className CSS class for the image.
 * @param {string} alt Alternative text.
 * @returns {string} HTML image tag, or an empty string for an unknown kind.
 */
export function buildKindIconHtml(kind, className = "section-icon", alt = "") {
    const src = KIND_ICONS[kind];
    if (!src) return "";
    return `<img class="${escapeHTML(className)}" src="${src}" alt="${escapeHTML(alt)}" width="50" height="40" loading="lazy">`;
}

function buildCssVariablesHtml(own, inherited) {
    const parts = ['<div class="component-css-vars"><h3>CSS Variables</h3>'];
    if (own.length) parts.push(buildCssVariableListHtml(own));
    else if (!inherited.length) {
        parts.push('<p class="css-variables-empty">No CSS variables are documented for this component.</p>');
    }
    for (const group of inherited) {
        parts.push(
            `<details class="css-variables-inherited"><summary>Inherited from ${escapeHTML(group.source)} (${group.variables.length})</summary>${buildCssVariableListHtml(group.variables)}</details>`
        );
    }
    parts.push("</div>");
    return parts.join("");
}

function classToView(cls, selected, filePath = "", previewText = "", previewTarget = "", options = {}) {
    const previewHeight = options.previewHeight || "";
    const members = cls.members;
    const sections = [];
    if (members.constructor) {
        sections.push({ title: "Constructor", items: [memberToItem(members.constructor)] });
    }
    if (members.staticFields.length) {
        sections.push({ title: "Static Properties", items: members.staticFields.map(fieldToItem) });
    }
    if (members.fields.length) {
        sections.push({ title: "Properties", items: members.fields.map(fieldToItem) });
    }
    if (members.staticGetters.length) {
        sections.push({ title: "Static Getters", items: members.staticGetters.map(memberToItem) });
    }
    if (members.staticSetters.length) {
        sections.push({ title: "Static Setters", items: members.staticSetters.map(memberToItem) });
    }
    if (members.staticMethods.length) {
        sections.push({ title: "Static Methods", items: members.staticMethods.map(memberToItem) });
    }
    if (members.getters.length) {
        sections.push({ title: "Getters", items: members.getters.map(memberToItem) });
    }
    if (members.setters.length) {
        sections.push({ title: "Setters", items: members.setters.map(memberToItem) });
    }
    if (members.methods.length) {
        sections.push({ title: "Methods", items: members.methods.map(memberToItem) });
    }

    const meta = [];
    const extendsLink = options.extendsLink;
    if (cls.extends) {
        if (extendsLink && extendsLink.file) {
            meta.push(
                `Extends: <a class="doc-class-link" href="#" data-section="${escapeHTML(
                    extendsLink.section || ""
                )}" data-file="${escapeHTML(extendsLink.file)}" data-path="${escapeHTML(
                    extendsLink.path || ""
                )}" data-class="${escapeHTML(extendsLink.className || "")}" data-kind="${escapeHTML(
                    extendsLink.kind || "class"
                )}">${escapeHTML(cls.extends)}</a>`
            );
        } else {
            meta.push("Extends: " + escapeHTML(cls.extends));
        }
    }
    if (cls.tag) meta.push(escapeHTML("Element tag: <" + cls.tag + ">"));
    if (cls.isExport) meta.push(escapeHTML(cls.isDefault ? "Default export" : "Named export"));

    let component = null;
    if (cls.tag) {
        const config = readComponentConfig(cls);
        const attributes = extractComponentAttributes(cls, options.inheritedAttributes || []);
        const exampleSnippet = cls.autodoc?.example || "";
        const elementSnippet = exampleSnippet || `<${cls.tag}></${cls.tag}>`;
        const usage = `<!-- ${cls.name} -->\n<script type="module">\n  import "juice/${filePath}";\n</script>\n\n${elementSnippet}`;
        const defaultPreviewPairs = attributes
            .filter((attribute) => attribute.preview !== undefined)
            .map((attribute) => [attribute.name, attribute.preview]);
        const explicitPreview = parsePreviewElementPairs(previewText, cls.tag);
        let previewElementPairs;
        if (explicitPreview.length > 1) {
            previewElementPairs = explicitPreview;
        } else {
            const previewMap = new Map(defaultPreviewPairs);
            if (explicitPreview.length === 1) {
                for (const [name, value] of explicitPreview[0]) previewMap.set(name, value);
            } else {
                for (const [name, value] of parseExampleAttributes(elementSnippet, cls.tag)) {
                    previewMap.set(name, value);
                }
            }
            previewElementPairs = [Array.from(previewMap.entries())];
        }
        const previewPairs = previewElementPairs.length === 1 ? previewElementPairs[0] : previewElementPairs;
        let previewMarkup = "";
        if (explicitPreview.length) previewMarkup = extractElementMarkup(previewText, cls.tag);
        if (!previewMarkup && exampleSnippet) previewMarkup = extractElementMarkup(exampleSnippet, cls.tag);
        if (!previewMarkup) {
            previewMarkup = previewElementPairs
                .map(
                    (pairs) =>
                        `<${cls.tag}` +
                        pairs
                            .map(([name, value]) => (value === null ? ` ${name}` : ` ${name}="${value}"`))
                            .join("") +
                        `></${cls.tag}>`
                )
                .join(" ");
        }
        const meta = FORM_COMPONENT_META[cls.tag] || null;
        let valueFormatsHtml = "";
        let cssVariablesHtml = "";
        if (meta) {
            const ownCssVariables = getFormComponentCssVariables(cls, options.source || "");
            const ownNames = new Set(ownCssVariables.map((item) => item.name));
            let inherited = options.inheritedCssVariables || [];
            if (!inherited.length && meta.inheritsInput) {
                inherited = [{ source: "InputComponent", variables: SHARED_INPUT_VARIABLES }];
            }
            inherited = inherited
                .map((group) => ({
                    source: group.source,
                    variables: (group.variables || []).filter((item) => !ownNames.has(item.name))
                }))
                .filter((group) => group.variables.length);
            valueFormatsHtml = buildValueFormatsHtml(meta);
            cssVariablesHtml = buildCssVariablesHtml(ownCssVariables, inherited);
        }
        const configRows = config.meta
            .map(
                (row) =>
                    `<tr><td><code>${escapeHTML(row.name)}</code></td><td>${escapeHTML(row.value)}</td></tr>`
            )
            .join("");
        const configHtml = configRows
            ? `<div class="component-config"><h3>Component Config</h3><div class="attributes-table-wrap"><table class="attributes-table config-table"><thead><tr><th>Config key</th><th>Value</th></tr></thead><tbody>${configRows}</tbody></table></div></div>`
            : "";
        component = {
            iconHtml: buildKindIconHtml("component", "title-icon"),
            name: escapeHTML(cls.name),
            tag: escapeHTML(cls.tag),
            tagDisplay: escapeHTML(`<${cls.tag}>`),
            file: escapeHTML(filePath),
            previewUrl: escapeHTML(previewTarget),
            previewHeight: escapeHTML(previewHeight),
            previewWrap: "",
            previewAttributes: escapeHTML(JSON.stringify(previewPairs)),
            previewMarkup: escapeHTML(previewTarget || previewMarkup),
            description: escapeHTML(cls.description || ""),
            tagsHtml: buildTagsHtml(cls.doc),
            featuresText: escapeHTML((cls.autodoc?.features || []).map((feature) => "• " + feature).join("\n")),
            valueFormatsHtml,
            cssVariablesHtml,
            configHtml,
            usage: escapeHTML(usage),
            attributes: attributes.length
                ? attributes.map((attribute) => ({
                      name: escapeHTML(attribute.name),
                      type: escapeHTML(attribute.type),
                      default: escapeHTML(attribute.default),
                      constraints: escapeHTML(attribute.constraints),
                      description: escapeHTML(attribute.description)
                  }))
                : [
                      {
                          name: "—",
                          type: "—",
                          default: "—",
                          constraints: "—",
                          description: "No configurable attributes were found for this component."
                      }
                  ]
        };
    }

    return {
        iconHtml: buildKindIconHtml("class", "title-icon"),
        name: escapeHTML(cls.name),
        description: escapeHTML(cls.description || ""),
        tagsHtml: buildTagsHtml(cls.doc),
        metaText: meta.join(" · "),
        isSelected: selected ? cls.name === selected.name : true,
        isComponent: !!cls.tag,
        component,
        sections
    };
}

/**
 * Builds the template context for the class page.
 * @param {{section?: string, file?: string, path?: string, className?: string}} entry
 * @param {Object} analysis Result of analyzeSource().
 * @returns {Object}
 */
export function buildClassPageContext(entry, analysis, options = {}) {
    const links = options.links || {};
    const inheritedAttributes = options.inheritedAttributes || [];
    const classes = analysis.classes || [];
    const selected = classes.find((cls) => cls.name === entry.className) || (classes.length === 1 ? classes[0] : null);
    const ordered = selected ? [selected, ...classes.filter((cls) => cls !== selected)] : classes.slice();
    const filePath = entry.file || "";
    const previewText = analysis.preview || "";
    const previewTarget = analysis.previewUrl
        ? resolvePreviewTarget(analysis.previewUrl, filePath)
        : analysis.previewPath
          ? resolvePreviewTarget(analysis.previewPath, filePath)
          : "";
    const previewHeight = analysis.previewHeight || "";
    const classViews = ordered.map((cls, index) =>
        classToView(cls, selected, filePath, previewText, index === 0 ? previewTarget : "", {
            extendsLink: links[cls.name] || null,
            previewHeight: index === 0 ? previewHeight : "",
            inheritedAttributes: cls === selected || (!selected && index === 0) ? inheritedAttributes : [],
            source: options.source || analysis.source || "",
            inheritedCssVariables:
                cls === selected || (!selected && index === 0) ? options.inheritedCssVariables || [] : []
        })
    );
    const componentPanels = classViews.map((view) => view.component).filter(Boolean);

    const moduleSections = [];
    if ((analysis.functions || []).length) {
        moduleSections.push({
            title: "Functions",
            iconHtml: "",
            items: analysis.functions.map(memberToItem)
        });
    }
    if ((analysis.variables || []).length) {
        moduleSections.push({
            title: "Variables",
            iconHtml: buildKindIconHtml("variable", "section-icon"),
            items: analysis.variables.map(variableToItem)
        });
    }

    const primary = selected
        ? classToView(selected, selected, filePath, "", "", {
              extendsLink: links[selected.name] || null,
              previewHeight,
              inheritedAttributes,
              source: options.source || analysis.source || "",
              inheritedCssVariables: options.inheritedCssVariables || []
          })
        : null;
    const noData = classViews.length === 0 && moduleSections.length === 0;
    const kindLabel = componentPanels.length ? "Component" : classViews.length ? "Class" : "Module";
    const moduleTagsHtml = buildTagsHtmlFromItems(analysis.docTags || []);
    const primaryDescription = primary ? selected.description || "" : "";
    const moduleDescription = analysis.description || "";
    const headerDescription = primaryDescription
        ? moduleDescription && moduleDescription !== primaryDescription
            ? moduleDescription
            : ""
        : moduleDescription;

    return {
        section: escapeHTML(entry.section || "module"),
        path: escapeHTML(entry.path || entry.file || ""),
        kindLabel,
        title: escapeHTML(primary ? selected.name : entry.className || analysis.title || entry.path || "Module"),
        description: escapeHTML(headerDescription),
        metaText: "",
        moduleTagsHtml,
        tag: selected?.tag ? escapeHTML(selected.tag) : "",
        extends: escapeHTML(selected?.extends || ""),
        componentPanels,
        classes: classViews,
        moduleSections,
        error: noData ? "No classes, functions, or variables were found in this file." : ""
    };
}
