/**
 * Finds the Juice repository used by the docs.
 * It checks juice.config.mjs, the saved location, then relative locations around
 * the docs folder (its parents, and common folder names inside them or inside
 * the docs folder), and saves the chosen location in localStorage.
 * @module docs/juice-root
 */

import config from "../../../juice.config.mjs";

const PROJECT_ROOT = new URL("../../../", import.meta.url);
const STORAGE_KEY = "juice-docs:juice-root";
const MAX_ANCESTOR_LEVELS = 4;
const JUICE_FOLDER_NAMES = ["vendor/juice/", "juice/", "js-juice/"];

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

function buildCandidateList(configured, stored) {
    const candidates = [];
    const seen = new Set();
    const add = (candidate) => {
        const value = normalizeCandidate(candidate);
        if (!value) return;
        const url = new URL(value, PROJECT_ROOT);
        if (seen.has(url.href)) return;
        seen.add(url.href);
        candidates.push({ candidate: value, url });
    };

    add(configured);
    add(stored);

    for (let level = 0; level <= MAX_ANCESTOR_LEVELS; level += 1) {
        const prefix = "../".repeat(level);
        if (level > 0) add(prefix);
        for (const folder of JUICE_FOLDER_NAMES) add(prefix + folder);
    }

    return candidates;
}

async function resolveJuiceRoot() {
    const configured = normalizeCandidate(config?.juiceRoot);
    const stored = readStoredRoot();
    const candidates = buildCandidateList(configured, stored);

    for (const { candidate, url } of candidates) {
        if (await isJuiceRoot(url)) {
            if (candidate !== stored) storeRoot(candidate);
            return url;
        }
    }

    return null;
}

export const JUICE_ROOT = await resolveJuiceRoot();
export const juice = JUICE_ROOT ? (await import(new URL("juice.js", JUICE_ROOT).href)).default : null;
