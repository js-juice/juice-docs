import juice from "../../../vendor/juice/juice.js";
const m = await juice.import("core/Template", "Template.mjs");
const Template = m.default;

const dom = {};

const CONTENT_DIR = new URL("../../content", import.meta.url).pathname;
const TPL_DIR = new URL("../../tpls", import.meta.url).pathname;

dom.content = document.getElementById("content");
dom.sidebar = document.getElementById("sidebar");
dom.sidebarMenu = document.getElementById("sidebar-menu");
dom.sourcePanel = document.getElementById("source-panel");

const contentTemplate = new Template({
    root: TPL_DIR,
    container: dom.content
});

const sidebarTemplate = new Template({
    root: TPL_DIR,
    container: dom.sidebarMenu
});

const sourceTemplate = new Template({
    root: TPL_DIR,
    container: dom.sourcePanel
});

export async function renderTemplate(tpl, context = {}) {
    if (!tpl.endsWith(".html")) tpl += ".html";
    const html = await contentTemplate.render("./" + tpl, context);
    dom.content.innerHTML = html;
    return html;
}

export async function renderContent(jsonPath, tpl = "content.html") {
    console.log(jsonPath, tpl);
    const context = await getContent(jsonPath);
    if (context.tpl) {
        tpl = context.tpl;
    }
    console.log(context, tpl);
    return renderTemplate(tpl, context);
}

export async function renderSidebarTemplate(tpl, context = {}) {
    if (!tpl.endsWith(".html")) tpl += ".html";
    const html = await sidebarTemplate.render("./" + tpl, context);
    dom.sidebarMenu.innerHTML = html;
    return html;
}

export async function renderSidebar(jsonPath, tpl = "sidebar.html") {
    const context = await getContent(jsonPath);
    if (context.tpl) {
        tpl = context.tpl;
    }
    return renderSidebarTemplate(tpl, context);
}

export async function renderSourceTemplate(context = {}) {
    const html = await sourceTemplate.render("./source-panel.html", context);
    dom.sourcePanel.innerHTML = html;
    return html;
}

export async function getContent(path) {
    if (!path.endsWith(".json")) {
        path += ".json";
    }
    const context = await fetch(CONTENT_DIR + "/" + path)
        .then((res) => res.json())
        .catch((err) => {
            console.error("Error loading JSON data:", err);
            return {};
        });

    return context;
}
