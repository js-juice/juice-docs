import { JUICE_ROOT } from "./juice-root.js";
import { getAnimationExamples } from "./animation-previews.js";

let componentPromise = null;

function loadPlaygroundComponent() {
    if (!JUICE_ROOT) return Promise.reject(new Error("Juice repo not found."));
    if (!componentPromise) {
        componentPromise = import(new URL("ui/playground/playground.mjs", JUICE_ROOT).href).catch((error) => {
            componentPromise = null;
            throw error;
        });
    }
    return componentPromise;
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

export async function mountPlayground(exampleId = "") {
    const host = document.getElementById("docs-playground");
    if (!host) return;
    try {
        await loadPlaygroundComponent();
        await customElements.whenDefined("juice-playground");
    } catch (error) {
        host.innerHTML = `<p class="playground-error">Could not load the playground component: ${escapeHtml(
            error && error.message ? error.message : String(error)
        )}</p>`;
        return;
    }
    host.setAttribute("juice-root", JUICE_ROOT.href);
    host.setAttribute("height", "620");
    const examples = getAnimationExamples();
    host.setExamples(examples);
    const wanted = String(exampleId || "").trim().toLowerCase();
    const target =
        examples.find((item) => item.id === wanted || item.file === wanted || item.file === wanted + ".html") ||
        examples[0];
    if (target) await host.loadExample(target);
}
