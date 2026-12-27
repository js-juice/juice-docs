/**
 * Finds the Juice repository used by the docs.
 * It checks juice.config.mjs, the saved location, sibling directories of juice-docs,
 * then the vendor submodule, and saves the chosen directory in localStorage.
 * @module docs/juice-root
 */

import config from "../../../juice.config.mjs";

const PROJECT_ROOT = new URL("../../../", import.meta.url);
const STORAGE_KEY = "juice-docs:juice-root";
const SIBLING_CANDIDATES = ["../../", "../juice/", "../js-juice/"];
const VENDOR_CANDIDATE = "vendor/juice/";

export const JUICE_ERROR = "Juice repo not found. Please set the Juice repo path in juice.config.mjs.";

function normalizeCandidate(path) {
    const value = String(path || "").trim();
    if (!value) return "";
    return value.endsWith("/") ? value : value + "/";
}

function readStoredRoot() {
    try {
        return normalizeCandidate(localStorage.getItem(STORAGE_KEY));
    } catch (error) {
        return "";
    }
}

function storeRoot(path) {
    try {
        localStorage.setItem(STORAGE_KEY, path);
    } catch (error) {
        // localStorage can be unavailable; the docs still work for this page load.
    }
}

async function isJuiceRoot(url) {
    try {
        const response = await fetch(new URL("juice.js", url), { cache: "no-store" });
        if (!response.ok) return false;
        const source = await response.text();
        return /\bclass\s+Juice\b/.test(source);
    } catch (error) {
        return false;
    }
}

async function resolveJuiceRoot() {
    const configured = normalizeCandidate(config?.juiceRoot);
    const stored = readStoredRoot();
    const candidates = [];
    if (configured) candidates.push(configured);
    if (stored && !candidates.includes(stored)) candidates.push(stored);
    for (const candidate of SIBLING_CANDIDATES) {
        if (!candidates.includes(candidate)) candidates.push(candidate);
    }
    if (!candidates.includes(VENDOR_CANDIDATE)) candidates.push(VENDOR_CANDIDATE);

    for (const candidate of candidates) {
        const url = new URL(candidate, PROJECT_ROOT);
        if (await isJuiceRoot(url)) {
            if (candidate !== stored) storeRoot(candidate);
            return url;
        }
    }

    return null;
}

export const JUICE_ROOT = await resolveJuiceRoot();
export const juice = JUICE_ROOT ? (await import(new URL("juice.js", JUICE_ROOT).href)).default : null;
