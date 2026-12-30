import { JUICE_ROOT, juice } from "./juice-root.js";
import { renderContent, renderSidebar, renderSidebarTemplate, renderTemplate, renderSourceTemplate, getContent } from "./render.js";
import { getManifestFiles, getSectionClasses, getSectionFolders, normalizeSection } from "./section-manifest.js";
import {
    analyzeSource,
    buildClassPageContext,
    extractComponentAttributes,
    getFormComponentCssVariables,
    resolveRelativePath
} from "./class-analysis.js";
import { SHARED_INPUT_VARIABLES } from "./form-component-meta.js";
import { highlightSource } from "./source-highlight.js";
import { getAnimationComponentExample, renderAnimationExamplesGallery } from "./animation-previews.js";
import { mountPlayground } from "./playground-view.js";

window.juice = juice;

function showJuiceMissingMessage() {
    const content = document.getElementById("content");
    if (!content) return;
    content.innerHTML =
        '<div class="juice-missing-message"><h1>Juice repo not found</h1>' +
        '<p>Please set the juice repo path in <code>juice.config.mjs</code>.</p></div>';
}

if (!juice || !JUICE_ROOT) {
    showJuiceMissingMessage();
    await new Promise(() => {});
}

const dom = {};
const m = await juice.import("core/Template", "Template.mjs");
const Template = m.default;

const juiceManifest = await juice.manifest();

console.log(juiceManifest);

const SEARCH_DATALIST_ID = "search-suggestions";

function populateSearchDatalist(manifest) {
    const input = document.getElementById("search-input");
    if (!input) return;
    let list = document.getElementById(SEARCH_DATALIST_ID);
    if (!list) {
        list = document.createElement("datalist");
        list.id = SEARCH_DATALIST_ID;
        document.body.appendChild(list);
    }
    const flat = manifest && manifest.flat ? manifest.flat : manifest || {};
    const folders = Array.isArray(flat.folders) ? flat.folders : [];
    const files = Array.isArray(flat.files) ? flat.files : [];
    const seen = new Set();
    const fragment = document.createDocumentFragment();
    const addOption = (value) => {
        if (typeof value !== "string" || !value || seen.has(value)) return;
        seen.add(value);
        const option = document.createElement("option");
        option.value = value;
        fragment.appendChild(option);
    };
    for (const folder of folders) addOption(folder.replace(/\/+$/, "") + "/");
    for (const file of files) addOption(file);
    list.replaceChildren(fragment);
    input.setAttribute("list", SEARCH_DATALIST_ID);
}

populateSearchDatalist(juiceManifest);

function isJSONFile(filepath) {
    return filepath.endsWith(".json");
}

const CONTENT_DIR = new URL("../../content", import.meta.url).pathname;

const template = new Template({
    root: new URL("../../tpls", import.meta.url).pathname
});

let lastAppliedHash = null;

function safeDecode(value) {
    try {
        return decodeURIComponent(value);
    } catch (error) {
        return value;
    }
}

const SECTION_ICONS = {
    animation: "docs/assets/images/section-animation.png",
    data: "docs/assets/images/section-data.png",
    forms: "docs/assets/images/section-forms.png",
    styles: "docs/assets/images/section-styles.png",
    ui: "docs/assets/images/section-ui.png"
};

function escapeHTML(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function buildSectionIconHtml(section) {
    const normalized = normalizeSection(section);
    const src = SECTION_ICONS[normalized];
    if (!src) return "";
    const label = normalized ? normalized.charAt(0).toUpperCase() + normalized.slice(1) : "";
    return `<img class="section-hero-icon" src="${escapeHTML(src)}" alt="${escapeHTML(label)} section icon" width="120" height="120">`;
}

function renderSidebarFolders(folders = []) {
    return folders
        .map((folder) => {
            const childFolders = folder.folders && folder.folders.length ? renderSidebarFolders(folder.folders) : "";
            const items = folder.items && folder.items.length
                ? `<ul>${folder.items
                      .map(
                          (item) =>
                              `<li><button type="button" class="class-link" data-section="${escapeHTML(item.section)}" data-file="${escapeHTML(item.file)}" data-path="${escapeHTML(item.path)}" data-class="${escapeHTML(item.className)}" data-kind="${escapeHTML(item.kind)}"><span class="class-name">${escapeHTML(item.className)}</span></button></li>`
                      )
                      .join("")}</ul>`
                : "";
            return `<details class="sidebar-accordion sidebar-folder" data-folder="${escapeHTML(folder.folder || folder.name)}"><summary><span class="sidebar-folder-name">${escapeHTML(folder.name)}</span><span class="sidebar-folder-count">${Number(folder.count) || 0}</span></summary><div class="sidebar-folder-body">${childFolders}${items}</div></details>`;
        })
        .join("");
}

function renderSectionFolders(folders = []) {
    return folders
        .map((folder) => {
            const childFolders = folder.folders && folder.folders.length ? renderSectionFolders(folder.folders) : "";
            const cards = folder.items && folder.items.length
                ? `<ul class="class-grid">${folder.items
                      .map(
                          (item) =>
                              `<li class="class-card"><span class="class-kind kind-${escapeHTML(item.kind)}">${escapeHTML(item.kind)}</span><strong class="class-card-name">${escapeHTML(item.className)}</strong><code class="class-card-path">${escapeHTML(item.path)}</code></li>`
                      )
                      .join("")}</ul>`
                : "";
            return `<details class="section-folder" data-folder="${escapeHTML(folder.folder || folder.name)}"><summary><span class="section-folder-name">${escapeHTML(folder.name)}</span><span class="section-folder-count">${Number(folder.count) || 0}</span></summary><div class="section-folder-body">${childFolders}${cards}</div></details>`;
        })
        .join("");
}

function activateHeaderLinkByName(section) {
    const normalized = normalizeSection(section);
    if (!normalized) return;
    let active = null;
    for (const link of dom.headerNavLinks || []) {
        const matches = normalizeSection(link.getAttribute("href") || "") === normalized;
        link.parentNode.classList.toggle("active", matches);
        if (matches) active = link;
    }
    dom.activeLink = active;
}

function buildClassHash(dataset) {
    const section = normalizeSection(dataset.section || dataset.file || "");
    if (!section) return "";
    const file = String(dataset.file || "");
    let path = String(dataset.path || "");
    if (!path && file.startsWith(section + "/")) path = file.slice(section.length + 1);
    if (!path) return `#${section}`;
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    let hash = `#${section}/${encodedPath}`;
    if (dataset.class) hash += `?class=${encodeURIComponent(dataset.class)}`;
    return hash;
}

function parseRouteHash(rawHash) {
    const raw = String(rawHash || "").replace(/^#/, "").trim();
    if (!raw) return null;
    const queryIndex = raw.indexOf("?");
    const pathPart = queryIndex > -1 ? raw.slice(0, queryIndex) : raw;
    const queryPart = queryIndex > -1 ? raw.slice(queryIndex + 1) : "";
    const segments = pathPart.split("/").map(safeDecode).filter(Boolean);
    if (!segments.length) return null;
    if (segments[0].toLowerCase() === "playground") {
        return { type: "playground", example: segments.slice(1).join("/") };
    }
    const section = normalizeSection(segments[0]);
    if (!section) return null;
    const path = segments.slice(1).join("/");
    if (!path) return { type: "section", section };
    const params = new URLSearchParams(queryPart);
    return {
        type: "class",
        section,
        file: `${section}/${path}`,
        path,
        className: params.get("class") || "",
        kind: path.includes("components/") ? "component" : "class"
    };
}

function setRouteHash(hash) {
    const target = hash || "";
    const current = location.hash || "";
    if (current === target) {
        lastAppliedHash = current;
        return;
    }
    const url = target || location.pathname + location.search;
    try {
        history.pushState(null, "", url);
    } catch (error) {
        location.hash = target;
    }
    lastAppliedHash = location.hash || target;
}

function setupHeaderLink(event, link) {
    event.preventDefault();
    for (const item of dom.headerNavLinks || []) {
        item.parentNode.classList.toggle("active", item === link);
    }
    dom.activeLink = link;
}

function hideSourcePanel() {
    if (!dom.sourcePanel) return;
    dom.sourcePanel.innerHTML = "";
    dom.sourcePanel.classList.remove("visible", "open");
}

async function showSourcePanel(file, source) {
    if (!dom.sourcePanel) return;
    const highlighted = highlightSource(source).replace(/\$/g, () => "$$");
    await renderSourceTemplate({ path: file, source: highlighted });
    dom.sourcePanel.classList.add("visible");
    dom.sourcePanel.classList.remove("open");
    const toggle = dom.sourcePanel.querySelector("#source-toggle");
    const close = dom.sourcePanel.querySelector("#source-close");
    if (toggle) toggle.addEventListener("click", () => dom.sourcePanel.classList.add("open"));
    if (close) close.addEventListener("click", () => dom.sourcePanel.classList.remove("open"));
}

async function renderSection(link, path, tpl) {
    hideSourcePanel();
    const source = path || (link instanceof HTMLAnchorElement ? link.getAttribute("href") : "");
    const section = normalizeSection(source);
    const stored = await getContent(section + ".json");
    const classes = getSectionClasses(section, juiceManifest);
    const folders = getSectionFolders(section, juiceManifest);
    const linkLabel =
        link instanceof HTMLAnchorElement && link.textContent.trim() ? link.textContent.trim() : stored.section || section;
    const intro = stored.content && stored.content.trim() ? stored.content : "";
    const context = {
        section: linkLabel,
        description: stored.description || `${linkLabel} section components and classes.`,
        content: intro,
        classes,
        folders,
        foldersHtml: renderSectionFolders(folders),
        examplesHtml: renderAnimationExamplesGallery(section),
        sectionIconHtml: buildSectionIconHtml(section)
    };
    await renderTemplate(tpl, context);
    await renderSidebarTemplate("sidebar", {
        section: linkLabel,
        folders,
        foldersHtml: renderSidebarFolders(folders)
    });
    dom.sidebar.classList.add("expanded");
    await mountComponentPreview();
    return context;
}


const DEFAULT_SECTION_LINKS = [
    { label: "Core", file: "core.json" },
    { label: "Animation", file: "animation.json" },
    { label: "Data", file: "data.json" },
    { label: "Forms", file: "forms.json" },
    { label: "Styles", file: "styles.json" },
    { label: "UI", file: "ui.json" }
];

function getReadmeFiles() {
    return getManifestFiles(juiceManifest)
        .filter((file) => {
            if (typeof file !== "string" || !/readme\.md$/i.test(file)) return false;
            const lower = file.toLowerCase();
            if (lower.includes("/examples/") || lower.includes("/externs/") || lower.includes("playground")) return false;
            return true;
        })
        .sort((a, b) => a.localeCompare(b));
}

async function renderDefaultSidebar() {
    await renderSidebarTemplate("default-sidebar", {
        sections: DEFAULT_SECTION_LINKS,
        readmes: getReadmeFiles()
    });
    dom.sidebar.classList.add("expanded");
}

async function openReadmeSource(file) {
    try {
        const response = await fetch(new URL(file, JUICE_ROOT));
        if (!response.ok) throw new Error(`Could not load ${file} (${response.status})`);
        const source = await response.text();
        await showSourcePanel(file, source);
    } catch (error) {
        console.error(error);
    }
}

async function loadTplLink(event, link, { updateHash = true } = {}) {
    event.preventDefault();
    console.log(link);
    let context = {},
        tpl = "content",
        path;
    if (link instanceof HTMLAnchorElement) {
        if (link.hasAttribute("data-cache")) context = link.getAttribute("data-cache");
        if (link.hasAttribute("data-tpl")) tpl = link.getAttribute("data-tpl");
    }

    if (typeof link === "string") {
        path = link;
    } else {
        const rawUrl = link.getAttribute("href");

        if (rawUrl.includes("::")) {
            [path, tpl] = rawUrl.split("::");
        } else {
            path = rawUrl;
        }
    }

    if (tpl === "juice-section") {
        await renderSection(link, path, tpl);
        const section = normalizeSection(path);
        activateHeaderLinkByName(section);
        if (updateHash) setRouteHash(`#${section}`);
    } else {
        await renderContent(path, tpl);
        if (path === "index.json" || path === "getting-started.json") {
            hideSourcePanel();
            for (const item of dom.headerNavLinks || []) item.parentNode.classList.remove("active");
            dom.activeLink = null;
            await renderDefaultSidebar();
        }
        if (path === "index.json") {
            window.scrollTo(0, 0);
            if (updateHash) setRouteHash("");
        }
    }

    return false;
}

console.log("DOM fully loaded and parsed");
dom.content = document.getElementById("content");
dom.sidebar = document.getElementById("sidebar");
dom.toggleButton = document.getElementById("toggle-sidebar");
dom.headerNav = document.getElementById("header-nav");
dom.sourcePanel = document.getElementById("source-panel");
dom.headerNavLinks = Array.from(dom.headerNav.querySelectorAll("a"));
dom.tplLinks = Array.from(document.querySelectorAll(".tpl-link"));

dom.toggleButton.addEventListener("click", () => {
    dom.sidebar.classList.toggle("expanded");
});

for (let link of dom.headerNavLinks) {
    link.addEventListener("click", (e) => setupHeaderLink(e, link));
}

for (let link of dom.tplLinks) {
    link.addEventListener("click", (e) => loadTplLink(e, link));
}

function waitForDefinition(tag, timeout = 2000) {
    if (customElements.get(tag)) return Promise.resolve(true);
    return new Promise((resolve) => {
        const timer = setTimeout(() => resolve(!!customElements.get(tag)), timeout);
        customElements.whenDefined(tag).then(() => {
            clearTimeout(timer);
            resolve(true);
        });
    });
}

function conventionalPreviewPath(file) {
    if (!file) return "";
    return file.replace(/\.[^./]+$/, "") + ".preview.html";
}

async function findConventionalPreview(file) {
    const candidate = conventionalPreviewPath(file);
    if (!candidate) return "";
    const url = new URL(candidate, JUICE_ROOT);
    try {
        const response = await fetch(url, { method: "HEAD" });
        return response.ok ? url.href : "";
    } catch (err) {
        return "";
    }
}

function upgradeFragmentScripts(fragment) {
    return String(fragment).replace(/<script\b([^>]*)>/gi, (match, attrs) => {
        const typeMatch = /\btype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs);
        if (typeMatch) {
            const type = (typeMatch[1] ?? typeMatch[2] ?? typeMatch[3] ?? "").trim().toLowerCase();
            if (type === "module" || (type && type !== "text/javascript" && type !== "application/javascript")) {
                return match;
            }
            return `<script${attrs.replace(typeMatch[0], 'type="module"')}>`;
        }
        return `<script type="module"${attrs}>`;
    });
}

function buildPreviewDocument(fragment, fragmentUrl) {
    const baseHref = new URL(".", fragmentUrl).href.replace(/"/g, "&quot;");
    const juiceHref = new URL("juice.js", JUICE_ROOT).href.replace(/"/g, "&quot;");
    const bodyContent = upgradeFragmentScripts(fragment);
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<base href="${baseHref}">
<style>
html, body { margin: 0; padding: 0; box-sizing: border-box; }
</style>
<script type="module">
import juice from "${juiceHref}";
window.juice = juice;
window.juiceRoot = "${JUICE_ROOT.href}";
</script>
</head>
<body>
${bodyContent}
</body>
</html>`;
}

function previewCustomTags(markup, rootTag = "") {
    const tags = new Set();
    if (rootTag) tags.add(String(rootTag).toLowerCase());
    const re = /<([a-z][\w-]*)\b/gi;
    let match;
    while ((match = re.exec(String(markup || "")))) {
        const name = match[1].toLowerCase();
        if (name.includes("-")) tags.add(name);
    }
    return Array.from(tags);
}

function getPreviewCanvasBaseHeight(canvas) {
    if (!canvas) return 0;
    const inline = parseFloat(canvas.style.height);
    if (Number.isFinite(inline) && inline > 0) return inline;
    const css = parseFloat(getComputedStyle(canvas).height);
    if (Number.isFinite(css) && css > 0) return css;
    return canvas.getBoundingClientRect().height || 0;
}

function setPreviewCanvasHeight(canvas, baseHeight, contentHeight) {
    if (!canvas) return;
    const required = Math.ceil(contentHeight);
    const expanded = required > baseHeight;
    const next = Math.max(baseHeight, required);
    canvas.classList.toggle("preview-expanded", expanded);
    const value = next + "px";
    if (canvas.style.height !== value) canvas.style.height = value;
}

function measurePreviewContentHeight(canvas, mount) {
    const style = getComputedStyle(canvas);
    const padTop = parseFloat(style.paddingTop) || 0;
    const padBottom = parseFloat(style.paddingBottom) || 0;
    let minTop = Infinity;
    let maxBottom = -Infinity;
    let count = 0;
    const include = (element) => {
        if (!(element instanceof Element)) return;
        const elementStyle = getComputedStyle(element);
        if (elementStyle.display === "none" || elementStyle.visibility === "hidden" || elementStyle.position === "fixed") return;
        const rect = element.getBoundingClientRect();
        if (rect.width <= 0 && rect.height <= 0) return;
        minTop = Math.min(minTop, rect.top);
        maxBottom = Math.max(maxBottom, rect.bottom);
        count += 1;
    };
    const walk = (root) => {
        for (const element of root.children) {
            include(element);
            if (element.shadowRoot) walk(element.shadowRoot);
            walk(element);
        }
    };
    walk(mount);
    if (!count) return 0;
    return (maxBottom - minTop) + padTop + padBottom;
}

function observePreviewContentSize(canvas, mount, baseHeight) {
    if (!canvas || !mount) return;
    let raf = 0;
    const observedRoots = new WeakSet();
    const roots = [];
    const observers = [];
    const scan = (root) => {
        const elements = [];
        if (root instanceof Element) elements.push(root);
        if (root.querySelectorAll) elements.push(...root.querySelectorAll("*"));
        for (const element of elements) {
            if (element.shadowRoot) observeRoot(element.shadowRoot);
        }
    };
    const run = () => {
        raf = 0;
        for (const root of roots) scan(root);
        setPreviewCanvasHeight(canvas, baseHeight, measurePreviewContentHeight(canvas, mount));
    };
    const schedule = () => {
        if (raf) return;
        raf = requestAnimationFrame(run);
    };
    const observeRoot = (root) => {
        if (!root || observedRoots.has(root)) return;
        observedRoots.add(root);
        roots.push(root);
        const observer = new MutationObserver(schedule);
        observer.observe(root, { childList: true, subtree: true, attributes: true, characterData: true });
        observers.push(observer);
        scan(root);
    };
    observeRoot(mount);
    setPreviewCanvasHeight(canvas, baseHeight, measurePreviewContentHeight(canvas, mount));
}

function observePreviewFrameSize(canvas, iframe, baseHeight) {
    if (!canvas || !iframe) return;
    let raf = 0;
    let observer = null;
    const measure = () => {
        raf = 0;
        try {
            const doc = iframe.contentDocument;
            if (!doc || !doc.documentElement) return;
            const body = doc.body;
            const contentHeight = Math.max(
                doc.documentElement.scrollHeight || 0,
                doc.documentElement.offsetHeight || 0,
                body ? body.scrollHeight || 0 : 0,
                body ? body.offsetHeight || 0 : 0
            );
            if (!contentHeight) return;
            const style = getComputedStyle(canvas);
            const padding = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
            setPreviewCanvasHeight(canvas, baseHeight, contentHeight + padding);
        } catch (err) {
            // Cross-origin iframe content cannot be measured.
        }
    };
    const schedule = () => {
        if (raf) return;
        raf = requestAnimationFrame(measure);
    };
    const attach = () => {
        measure();
        try {
            const doc = iframe.contentDocument;
            if (!doc || !doc.documentElement) return;
            if (observer) observer.disconnect();
            observer = new MutationObserver(schedule);
            observer.observe(doc.documentElement, { childList: true, subtree: true, attributes: true, characterData: true });
        } catch (err) {
            // Cross-origin iframe content cannot be observed.
        }
    };
    iframe.addEventListener("load", () => {
        attach();
        schedule();
    });
    attach();
    schedule();
}

async function mountPreviewPanel(preview) {
    const mount = preview.querySelector(".component-preview-mount");
    const status = preview.querySelector(".component-preview-status");
    const file = preview.dataset.file || "";
    const tag = preview.dataset.tag || "";
    const previewUrl = preview.dataset.previewUrl || "";
    const previewHeight = (preview.dataset.previewHeight || "").trim();
    const canvas = preview.querySelector(".component-preview-canvas");
    if (canvas && previewHeight) {
        canvas.style.height = /^\d+(\.\d+)?$/.test(previewHeight) ? previewHeight + "px" : previewHeight;
    }
    let parsedAttributes = [];
    try {
        parsedAttributes = JSON.parse(preview.dataset.attributes || "[]");
    } catch (err) {
        parsedAttributes = [];
    }
    const isSinglePairList =
        Array.isArray(parsedAttributes) &&
        parsedAttributes.length > 0 &&
        parsedAttributes.every((item) => Array.isArray(item) && typeof item[0] === "string");
    const attributeSets = isSinglePairList
        ? [parsedAttributes]
        : Array.isArray(parsedAttributes) && parsedAttributes.length
          ? parsedAttributes
          : [[]];
    if (previewUrl) {
        try {
            const iframe = document.createElement("iframe");
            iframe.className = "component-preview-frame";
            const isAbsolute = /^[a-z][a-z0-9+.-]*:/i.test(previewUrl) || previewUrl.startsWith("//");
            const targetUrl = isAbsolute ? previewUrl : new URL(previewUrl, JUICE_ROOT).href;
            const wrapFragment = preview.dataset.previewWrap === "true" || !isAbsolute;
            if (!wrapFragment) {
                iframe.src = targetUrl;
            } else {
                const response = await fetch(targetUrl);
                if (!response.ok) {
                    throw new Error(`Could not load preview file ${previewUrl} (${response.status})`);
                }
                const fragment = await response.text();
                iframe.srcdoc = buildPreviewDocument(fragment, targetUrl);
            }
            iframe.title = tag ? `Live preview of ${tag}` : "Live preview";
            iframe.loading = "lazy";
            mount.appendChild(iframe);
            observePreviewFrameSize(canvas, iframe, getPreviewCanvasBaseHeight(canvas));
            preview.classList.add("ready");
            if (status) status.textContent = "";
        } catch (err) {
            console.error("Component preview failed:", err);
            preview.classList.add("failed");
            if (status) status.textContent = "Preview could not load: " + (err && err.message ? err.message : String(err));
        }
        return;
    }
    if (!file || !tag) {
        preview.classList.add("failed");
        if (status) status.textContent = "Preview is not available for this component.";
        return;
    }
    try {
        await import(new URL(file, JUICE_ROOT).href);
        if (file.startsWith("forms/")) {
            try {
                await import(new URL("forms/index.mjs", JUICE_ROOT).href);
            } catch (err) {
                console.warn("Could not load the full forms bundle for the preview.", err);
            }
        }
        const markup = (preview.dataset.previewMarkup || "").trim();
        if (markup) {
            mount.innerHTML = markup;
            const tags = previewCustomTags(markup, tag);
            for (const name of tags) {
                if (!customElements.get(name)) await waitForDefinition(name, 500);
            }
            if (!customElements.get(tag.toLowerCase())) {
                throw new Error(`The element <${tag}> did not register when ${file} loaded.`);
            }
        } else {
            const defined = await waitForDefinition(tag);
            if (!defined || !customElements.get(tag)) {
                throw new Error(`The element <${tag}> did not register when ${file} loaded.`);
            }
            for (const pairs of attributeSets) {
                const element = document.createElement(tag);
                for (const [name, value] of pairs) {
                    if (value === null) element.setAttribute(name, "");
                    else element.setAttribute(name, value);
                }
                mount.appendChild(element);
            }
        }
        observePreviewContentSize(canvas, mount, getPreviewCanvasBaseHeight(canvas));
        preview.classList.add("ready");
        if (status) status.textContent = "";
    } catch (err) {
        console.error("Component preview failed:", err);
        preview.classList.add("failed");
        if (status) status.textContent = "Preview could not load: " + (err && err.message ? err.message : String(err));
    }
}

async function mountComponentPreview() {
    const previews = Array.from(dom.content.querySelectorAll(".component-preview"));
    await Promise.all(previews.map((preview) => mountPreviewPanel(preview)));
}

const fileAnalysisCache = new Map();

async function loadFileAnalysis(file) {
    if (fileAnalysisCache.has(file)) return fileAnalysisCache.get(file);
    const pending = (async () => {
        const response = await fetch(new URL(file, JUICE_ROOT));
        if (!response.ok) throw new Error(`Could not load ${file} (${response.status})`);
        const source = await response.text();
        return { source, analysis: analyzeSource(source) };
    })();
    fileAnalysisCache.set(file, pending);
    return pending;
}

function fileToEntry(file, className = "") {
    const normalized = String(file || "").replace(/\\/g, "/");
    const slash = normalized.indexOf("/");
    const section = slash > -1 ? normalized.slice(0, slash) : normalized;
    const path = slash > -1 ? normalized.slice(slash + 1) : normalized;
    return {
        section,
        file: normalized,
        path,
        className,
        kind: normalized.includes("/components/") ? "component" : "class"
    };
}

async function resolveExtendsTarget(entry, analysis, cls) {
    const raw = String(cls.extends || "").trim();
    if (!raw) return null;
    const root = raw.split(".")[0].trim();
    const local = (analysis.classes || []).find((item) => item.name === root);
    if (local) return { ...fileToEntry(entry.file, local.name), label: raw };
    const imp = (analysis.imports || []).find((item) => item.local === root);
    if (!imp) return null;
    const targetFile = resolveRelativePath(entry.file, imp.source);
    if (!targetFile) return null;
    let targetInfo;
    try {
        targetInfo = await loadFileAnalysis(targetFile);
    } catch (err) {
        return null;
    }
    const targetClasses = targetInfo.analysis.classes || [];
    let target = null;
    if (imp.imported === "default") {
        target =
            targetClasses.find((item) => item.name === root) ||
            targetClasses.find((item) => item.isDefault) ||
            (targetClasses.length === 1 ? targetClasses[0] : null);
    } else if (imp.imported !== "*") {
        target = targetClasses.find((item) => item.name === imp.imported) || targetClasses.find((item) => item.name === root);
    }
    return { ...fileToEntry(targetFile, target?.name || ""), label: raw, resolved: !!target };
}

async function resolveClassLinks(entry, analysis) {
    const links = {};
    for (const cls of analysis.classes || []) {
        if (!cls.extends) continue;
        links[cls.name] = await resolveExtendsTarget(entry, analysis, cls);
    }
    return links;
}

async function collectInheritedAttributes(entry, analysis, cls, seen = new Set(), depth = 0) {
    if (!cls || !cls.extends || depth > 6) return [];
    const key = (entry.file || "") + "::" + (cls.extends || "");
    if (seen.has(key)) return [];
    seen.add(key);
    const target = await resolveExtendsTarget(entry, analysis, cls);
    if (!target || !target.file || !target.className) return [];
    let targetInfo;
    try {
        targetInfo = await loadFileAnalysis(target.file);
    } catch (err) {
        return [];
    }
    const targetCls = (targetInfo.analysis.classes || []).find((item) => item.name === target.className);
    if (!targetCls) return [];
    const own = extractComponentAttributes(targetCls).map((attribute) => ({
        ...attribute,
        inheritedFrom: targetCls.name
    }));
    const ancestor = await collectInheritedAttributes(
        fileToEntry(target.file, targetCls.name),
        targetInfo.analysis,
        targetCls,
        seen,
        depth + 1
    );
    const names = new Set(own.map((item) => item.name));
    return own.concat(ancestor.filter((item) => !names.has(item.name)));
}

async function collectInheritedCssVariables(entry, analysis, cls, seen = new Set(), depth = 0) {
    if (!cls || !cls.extends || depth > 6) return [];
    const key = (entry.file || "") + "::" + (cls.extends || "");
    if (seen.has(key)) return [];
    seen.add(key);
    const target = await resolveExtendsTarget(entry, analysis, cls);
    if (!target || !target.file) return [];
    if (target.className === "InputComponent" || target.file === "forms/components/input-component.mjs") {
        return [{ source: "InputComponent", variables: SHARED_INPUT_VARIABLES }];
    }
    if (!target.className) return [];
    let targetInfo;
    try {
        targetInfo = await loadFileAnalysis(target.file);
    } catch (err) {
        return [];
    }
    const targetCls = (targetInfo.analysis.classes || []).find((item) => item.name === target.className);
    if (!targetCls) return [];
    const groups = [];
    const own = getFormComponentCssVariables(targetCls, targetInfo.source);
    if (own.length) groups.push({ source: targetCls.name, variables: own });
    const ancestor = await collectInheritedCssVariables(
        fileToEntry(target.file, targetCls.name),
        targetInfo.analysis,
        targetCls,
        seen,
        depth + 1
    );
    return groups.concat(ancestor);
}

async function renderClassPage(dataset) {
    const entry = {
        section: dataset.section || "",
        file: dataset.file || "",
        path: dataset.path || dataset.file || "",
        className: dataset.class || ""
    };
    const url = new URL(entry.file, JUICE_ROOT);
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Could not load ${entry.file} (${response.status})`);
    }
    const source = await response.text();
    const analysis = analyzeSource(source);
    fileAnalysisCache.set(entry.file, Promise.resolve({ source, analysis }));
    const links = await resolveClassLinks(entry, analysis);
    const classes = analysis.classes || [];
    const selected = classes.find((cls) => cls.name === entry.className) || (classes.length === 1 ? classes[0] : null);
    const inheritedAttributes =
        selected && selected.isComponent ? await collectInheritedAttributes(entry, analysis, selected) : [];
    const inheritedCssVariables =
        selected && selected.isComponent ? await collectInheritedCssVariables(entry, analysis, selected) : [];
    const context = buildClassPageContext(entry, analysis, {
        links,
        inheritedAttributes,
        inheritedCssVariables,
        source
    });
    if (context.kindLabel === "Component") {
        const animationExample = getAnimationComponentExample(entry.file);
        if (animationExample) {
            for (const panel of context.componentPanels) {
                panel.previewUrl = animationExample.url;
                panel.previewHeight = String(animationExample.height);
                panel.previewMarkup = animationExample.markup;
                panel.previewWrap = "true";
            }
        } else {
            const hasExplicitPreview = context.componentPanels.some((panel) => panel.previewUrl);
            if (!hasExplicitPreview) {
                const filePreviewUrl = await findConventionalPreview(entry.file);
                if (filePreviewUrl) {
                    for (const panel of context.componentPanels) panel.previewUrl = filePreviewUrl;
                }
            }
        }
    }
    const pageTemplate = context.kindLabel === "Component" ? "component-page" : "class-page";
    await renderTemplate(pageTemplate, context);
    if (context.kindLabel === "Component") await mountComponentPreview();
    await showSourcePanel(entry.file, source);
    return context;
}

function findSidebarLink(dataset) {
    const buttons = Array.from(dom.sidebar.querySelectorAll(".class-link"));
    return (
        buttons.find((btn) => btn.dataset.file === dataset.file && btn.dataset.class === dataset.class) ||
        buttons.find((btn) => btn.dataset.file === dataset.file) ||
        null
    );
}

async function openClass(dataset, { updateHash = true } = {}) {
    let link = findSidebarLink(dataset);
    if (!link && dataset.section) {
        const folders = getSectionFolders(dataset.section, juiceManifest);
        await renderSidebarTemplate("sidebar", {
            section: dataset.section,
            folders,
            foldersHtml: renderSidebarFolders(folders)
        });
        dom.sidebar.classList.add("expanded");
        link = findSidebarLink(dataset);
    }
    const previous = dom.sidebar.querySelector(".class-link.active");
    if (previous) previous.classList.remove("active");
    if (link) {
        link.classList.add("active");
        let folder = link.closest("details.sidebar-folder");
        while (folder) {
            folder.open = true;
            folder = folder.parentElement ? folder.parentElement.closest("details.sidebar-folder") : null;
        }
    }
    activateHeaderLinkByName(dataset.section);
    try {
        await renderClassPage(dataset);
    } catch (err) {
        console.error(err);
        hideSourcePanel();
        await renderTemplate("class-page", {
            section: dataset.section || "",
            path: dataset.path || dataset.file || "",
            kindLabel: dataset.kind === "component" ? "Component" : "Class",
            title: dataset.class || "Class",
            description: "",
            metaText: "",
            moduleTagsHtml: "",
            componentPanels: [],
            classes: [],
            moduleSections: [],
            error: err.message
        });
    }
    if (updateHash) {
        const hash = buildClassHash(dataset);
        if (hash) setRouteHash(hash);
    }
}

let hasAppliedRoute = false;

async function openPlayground(exampleId = "") {
    hideSourcePanel();
    await renderTemplate("playground", { exampleId });
    await renderDefaultSidebar();
    for (const item of dom.headerNavLinks || []) item.parentNode.classList.remove("active");
    dom.activeLink = null;
    window.scrollTo(0, 0);
    await mountPlayground(exampleId);
}

async function hasSectionContent(section) {
    try {
        const response = await fetch(new URL(CONTENT_DIR + "/" + section + ".json", location.href));
        return response.ok;
    } catch (error) {
        return false;
    }
}

async function applyHashRoute() {
    const rawHash = location.hash || "";
    if (rawHash === lastAppliedHash) return;
    const anchorId = rawHash ? safeDecode(rawHash.replace(/^#/, "").split("?")[0]) : "";
    // Plain in-page links (no tpl-link class) keep their normal anchor behavior.
    if (hasAppliedRoute && anchorId && document.getElementById(anchorId)) {
        lastAppliedHash = rawHash;
        return;
    }
    lastAppliedHash = rawHash;
    if (!rawHash) {
        await loadTplLink(new Event("load"), "index.json", { updateHash: false });
        hasAppliedRoute = true;
        return;
    }
    const route = parseRouteHash(rawHash);
    if (!route) {
        await loadTplLink(new Event("load"), "index.json", { updateHash: false });
        hasAppliedRoute = true;
        return;
    }
    if (route.type === "playground") {
        hasAppliedRoute = true;
        await openPlayground(route.example);
        return;
    }
    if (route.type === "section" && !(await hasSectionContent(route.section))) {
        await loadTplLink(new Event("load"), "index.json", { updateHash: false });
        hasAppliedRoute = true;
        const target = anchorId ? document.getElementById(anchorId) : null;
        if (target) target.scrollIntoView();
        return;
    }
    hasAppliedRoute = true;
    if (route.type === "section") {
        await renderSection(null, `${route.section}.json`, "juice-section");
        activateHeaderLinkByName(route.section);
        return;
    }
    await openClass(
        {
            section: route.section,
            file: route.file,
            path: route.path,
            class: route.className,
            kind: route.kind
        },
        { updateHash: false }
    );
}

dom.sidebar.addEventListener("click", async (event) => {
    const playgroundLink = event.target.closest(".sidebar-playground-link");
    if (playgroundLink) {
        event.preventDefault();
        if (location.hash === "#playground") await openPlayground("");
        else location.hash = "#playground";
        return;
    }
    const defaultLink = event.target.closest(".sidebar-default-link");
    if (defaultLink) {
        event.preventDefault();
        await loadTplLink(event, defaultLink);
        return;
    }
    const readmeLink = event.target.closest(".sidebar-readme-link");
    if (readmeLink) {
        event.preventDefault();
        await openReadmeSource(readmeLink.dataset.file);
        return;
    }
    const trigger = event.target.closest(".class-link");
    if (!trigger) return;
    event.preventDefault();
    await openClass(trigger.dataset);
});

dom.content.addEventListener("click", async (event) => {
    const trigger = event.target.closest(".doc-class-link");
    if (!trigger) return;
    event.preventDefault();
    await openClass(trigger.dataset);
});

window.addEventListener("hashchange", applyHashRoute);
window.addEventListener("popstate", applyHashRoute);
applyHashRoute();
