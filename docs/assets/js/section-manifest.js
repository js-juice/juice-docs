/**
 * Reads the Juice manifest and builds class/component lists per section.
 * @module docs/section-manifest
 */

const EXCLUDED_SEGMENTS = new Set([
    "backups",
    "examples",
    "scripts",
    "staging",
    "tmp",
    "tests",
    "test",
    "__tests__",
    "check-list.mjs"
]);
const SOURCE_EXTENSIONS = [".mjs", ".js"];

function toClassName(basename) {
    if (/[A-Z]/.test(basename)) {
        return basename.replace(/^_+/, "");
    }
    return basename
        .split(/[-_.]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join("");
}

function isSourceFile(file) {
    const lower = file.toLowerCase();
    if (!SOURCE_EXTENSIONS.some((ext) => lower.endsWith(ext))) return false;
    if (lower.endsWith(".test.mjs") || lower.endsWith(".test.js")) return false;
    const parts = lower.split("/");
    if (parts.some((part) => EXCLUDED_SEGMENTS.has(part))) return false;
    const filename = parts[parts.length - 1];
    if (filename.startsWith("generate-")) return false;
    return true;
}

export function getManifestFiles(manifest) {
    if (Array.isArray(manifest?.flat?.files)) return manifest.flat.files;
    if (Array.isArray(manifest?.files)) return manifest.files;
    return [];
}

export function normalizeSection(section) {
    if (typeof section !== "string") return "";
    let value = section.trim().toLowerCase().replace(/\\/g, "/");
    value = value.replace(/^\/+|\/+$/g, "");
    if (value.startsWith("juice/")) value = value.slice(6);
    return value.split("/")[0].split(".")[0];
}

/**
 * Returns the classes and subcomponents of a Juice section.
 * @param {string} section Section name, e.g. "core", "animation", "forms".
 * @param {Object} manifest Manifest object returned by juice.manifest().
 * @returns {Array<{name: string, className: string, file: string, path: string, folder: string, kind: string}>}
 */
export function getSectionClasses(section, manifest) {
    const normalized = normalizeSection(section);
    if (!normalized) return [];
    const prefix = normalized + "/";
    const entries = [];
    for (const file of getManifestFiles(manifest)) {
        if (typeof file !== "string") continue;
        if (!file.startsWith(prefix)) continue;
        if (!isSourceFile(file)) continue;
        const relativePath = file.slice(prefix.length);
        const segments = relativePath.split("/");
        const filename = segments[segments.length - 1];
        const basename = filename.replace(/\.[^.]+$/, "");
        entries.push({
            section: normalized,
            name: basename,
            className: toClassName(basename),
            file,
            path: relativePath,
            folder: segments.length > 1 ? segments.slice(0, -1).join("/") : "",
            kind: segments.includes("components") ? "component" : "class"
        });
    }
    return entries.sort((a, b) => a.file.localeCompare(b.file));
}

/**
 * Groups the classes of a section into a nested folder tree.
 * Root-level files use the section name as their folder.
 * @param {string} section Section name.
 * @param {Object} manifest Manifest object returned by juice.manifest().
 * @returns {Array<{name: string, folder: string, count: number, items: Array, folders: Array}>}
 */
export function getSectionFolders(section, manifest) {
    const normalized = normalizeSection(section);
    if (!normalized) return [];
    const classes = getSectionClasses(normalized, manifest);
    const root = new Map();

    for (const entry of classes) {
        const segments = entry.folder ? entry.folder.split("/") : [normalized];
        let foldersMap = root;
        let folderPath = "";
        let node = null;
        for (const segment of segments) {
            folderPath = folderPath ? folderPath + "/" + segment : segment;
            if (!foldersMap.has(segment)) {
                foldersMap.set(segment, {
                    name: segment,
                    folder: folderPath,
                    items: [],
                    folders: new Map()
                });
            }
            node = foldersMap.get(segment);
            foldersMap = node.folders;
        }
        node.items.push(entry);
    }

    const finalize = (foldersMap) => {
        let nodes = Array.from(foldersMap.values()).map((node) => ({
            name: node.name,
            folder: node.folder,
            items: node.items,
            folders: finalize(node.folders)
        }));

        nodes = nodes.map((node) => {
            let current = node;
            while (!current.items.length && current.folders.length === 1) {
                const child = current.folders[0];
                current = {
                    name: current.name + "/" + child.name,
                    folder: child.folder,
                    items: child.items,
                    folders: child.folders
                };
            }
            return current;
        });

        for (const node of nodes) {
            node.folders.sort((a, b) => a.name.localeCompare(b.name));
            node.items.sort((a, b) => a.file.localeCompare(b.file));
            node.count = node.items.length + node.folders.reduce((sum, folder) => sum + folder.count, 0);
        }

        return nodes.sort((a, b) => a.name.localeCompare(b.name));
    };

    return finalize(root);
}

