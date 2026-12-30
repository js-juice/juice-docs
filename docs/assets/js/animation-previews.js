const EXAMPLE_FILES = {
    stage: {
        file: "stage.html",
        title: "Stage",
        description: "A 60 fps animation stage with a grid, a moving probe, and timeline controls.",
        markup: "<animation-stage>",
        height: 520
    },
    "viewer-stage": {
        file: "viewer-stage.html",
        title: "Viewer + Stage + Minimap",
        description: "A viewport around a large world stage, with a camera that follows the probe and a minimap.",
        markup: "<animation-viewer> + <animation-stage> + <animation-minimap>",
        height: 600
    },
    "sprite-base": {
        file: "sprite-base.html",
        title: "Sprite Sheet",
        description: "An animation-sprite playing a 30-frame rocket sprite sheet inside a stage.",
        markup: "<animation-sprite>",
        height: 520
    },
    "sprite-extended": {
        file: "sprite-extended.html",
        title: "Extended Sprite Component",
        description: "A custom rocket-sprite element that extends AnimationSprite and animates its yaw frame.",
        markup: "<rocket-sprite>",
        height: 520
    },
    body: {
        file: "body.html",
        title: "Animation Body",
        description: "An animation-component driven across the stage with position and rotation animation.",
        markup: "<animation-component>",
        height: 480
    },
    timeline: {
        file: "timeline.html",
        title: "Timeline",
        description: "A looping four second cycle that updates a progress bar, time, frame, fps, and play state.",
        markup: "<animation-stage> + <timeline-controls>",
        height: 400
    },
    easing: {
        file: "easing.html",
        title: "Easing Functions",
        description: "Every easing function shown as a curve, a moving track, and a live value.",
        markup: "Easing functions",
        height: 940
    },
    "custom-easing": {
        file: "custom-easing.html",
        title: "Custom Easing Editor",
        description: "An interactive cubic bezier editor that compares a custom curve with linear motion and exports CSS.",
        markup: "Custom cubic bezier",
        height: 660
    },
    "particle-world": {
        file: "particle-world.html",
        title: "Particle World",
        description: "A WebGL particle world with orbit, repel, and pointer target controls.",
        markup: "<particle-world>",
        height: 560
    },
    emitter: {
        file: "emitter.html",
        title: "Particle Emitter",
        description: "A canvas particle emitter with play/pause, burst, and click-to-move controls.",
        markup: "ParticleEmitter",
        height: 500
    },
    canvas: {
        file: "canvas.html",
        title: "Animation Canvas",
        description: "An animation-canvas element drawing an animated loop on its native canvas.",
        markup: "<animation-canvas>",
        height: 420
    }
};

const COMPONENT_EXAMPLE_MAP = {
    "animation/components/stage.mjs": "stage",
    "animation/components/stats.mjs": "stage",
    "animation/components/viewer.mjs": "viewer-stage",
    "animation/components/minimap.mjs": "viewer-stage",
    "animation/components/background.mjs": "viewer-stage",
    "animation/components/anchor.mjs": "viewer-stage",
    "animation/components/layer.mjs": "viewer-stage",
    "animation/components/marker.mjs": "viewer-stage",
    "animation/components/sprite.mjs": "sprite-base",
    "animation/components/animation-block.mjs": "sprite-extended",
    "animation/components/animation-component.mjs": "body",
    "animation/components/body2d.mjs": "body",
    "animation/components/container.mjs": "body",
    "animation/components/timeline-controls.mjs": "timeline",
    "animation/components/particle-world.mjs": "particle-world",
    "animation/components/particle-emitter.mjs": "emitter",
    "animation/components/canvas/animation-canvas.mjs": "canvas"
};

const GALLERY_ORDER = [
    "stage",
    "viewer-stage",
    "sprite-base",
    "sprite-extended",
    "body",
    "timeline",
    "easing",
    "custom-easing",
    "particle-world",
    "emitter"
];

function exampleUrl(file) {
    return new URL(`../animation-examples/${file}`, import.meta.url).href;
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

export function getAnimationExamples() {
    return GALLERY_ORDER.map((id) => {
        const entry = EXAMPLE_FILES[id];
        return { id, ...entry, url: exampleUrl(entry.file) };
    });
}

export function getAnimationComponentExample(file) {
    const normalized = String(file || "").replace(/\\/g, "/").replace(/^\/+/, "");
    const id = COMPONENT_EXAMPLE_MAP[normalized];
    if (!id) return null;
    const entry = EXAMPLE_FILES[id];
    return { id, ...entry, url: exampleUrl(entry.file) };
}

export function renderAnimationExamplesGallery(section) {
    if (section !== "animation") return "";
    const cards = getAnimationExamples()
        .map(
            (example) => `<article class="animation-example-card">
    <div class="animation-example-head">
        <div class="animation-example-head-copy">
            <h3>${escapeHtml(example.title)}</h3>
            <p>${escapeHtml(example.description)}</p>
        </div>
        <a class="animation-example-playground-link" href="#playground/${escapeHtml(example.id)}">Open in Playground</a>
    </div>
    <div class="component-preview animation-example-preview" data-file="" data-tag="${escapeHtml(example.id)}" data-attributes="[]" data-preview-url="${escapeHtml(example.url)}" data-preview-height="${example.height}" data-preview-wrap="true" data-preview-markup="${escapeHtml(example.markup)}">
        <div class="component-preview-head">
            <span class="component-label">Live example</span>
            <code class="component-preview-markup">${escapeHtml(example.markup)}</code>
        </div>
        <div class="component-preview-canvas">
            <div class="component-preview-mount"></div>
        </div>
        <p class="component-preview-status"></p>
    </div>
</article>`
        )
        .join("\n");
    return `<section class="section-examples">
    <h2>Animation Examples</h2>
    <p class="section-examples-intro">Working examples ported from the Juice animation playground. Each example runs inside its own animation stage or viewer and loads components from the configured Juice repo.</p>
    <div class="animation-example-grid">
${cards}
    </div>
</section>`;
}
