/**
 * Documentation metadata for Juice form components.
 * Value formats are grouped by tag. CSS variable descriptions are merged with
 * variables parsed from the component source and its AUTODOC block.
 * @module docs/form-component-meta
 */

export const SHARED_INPUT_VARIABLES = [
    { name: "--form-font-family", description: "Font family used by the form field shell." },
    { name: "--form-font-size", description: "Base font size of form text." },
    { name: "--form-input-font-family", description: "Font family of the input control text." },
    { name: "--form-label-weight", description: "Font weight of field labels." },
    { name: "--form-label-color", description: "Text color of field labels." },
    { name: "--form-label-font-size", description: "Font size of field labels." },
    { name: "--form-label-text-transform", description: "Text transform of field labels." },
    { name: "--label-inside-bgcolor", description: "Background of the label when `label-placement=\"inside\"`." },
    { name: "--form-description-color", description: "Text color of field descriptions." },
    { name: "--form-guidance-color", description: "Text color of validation guidance." },
    { name: "--form-feedback-color", description: "Text color of validation feedback." },
    { name: "--validation-color", description: "Color of the validation message." },
    { name: "--validation-message-color", description: "Text color of the validation message." },
    { name: "--juice-validation-color-invalid", description: "Shared color for invalid states." },
    { name: "--input-border", description: "Border of the input wrapper." },
    { name: "--input-border-color", description: "Border color of the input wrapper." },
    { name: "--input-border-radius", description: "Corner radius of the input wrapper." },
    { name: "--input-height", description: "Height of the native input area." },
    { name: "--input-padding", description: "Inner padding of the input wrapper." },
    { name: "--input-control-size", description: "Computed full control size: height plus padding." },
    { name: "--input-bgcolor", description: "Base background of the input wrapper." },
    { name: "--input-color", description: "Text color inside the input wrapper." },
    { name: "--input-text-indent", description: "Left text indent inside the input." },
    { name: "--input-state-bgcolor", description: "Background for the current field state." },
    { name: "--input-focus-bgcolor", description: "Background for focused fields." },
    { name: "--input-prefill-bgcolor", description: "Background for prefilled fields." },
    { name: "--input-valid-bgcolor", description: "Background for valid fields." },
    { name: "--input-incomplete-bgcolor", description: "Background for incomplete fields." },
    { name: "--input-invalid-bgcolor", description: "Background for invalid fields." },
    { name: "--input-readonly-bgcolor", description: "Background for read-only fields." },
    { name: "--input-disabled-bgcolor", description: "Background for disabled fields." }
];

export const GLOBAL_CSS_VAR_DESCRIPTIONS = {
    "--form-accent-color": "Shared accent color for active, focus, and selected states.",
    "--form-border-radius": "Shared corner radius for form controls.",
    "--form-input-border-radius": "Corner radius used by form input controls.",
    "--form-primary-color": "Shared primary color for form controls.",
    "--form-label-weight": "Font weight of field labels.",
    "--form-label-color": "Text color of field labels.",
    "--form-description-color": "Text color of field descriptions.",
    "--form-guidance-color": "Text color of validation guidance.",
    "--juice-validation-color-invalid": "Shared color for invalid states.",
    "--juice-validation-color-valid": "Shared color for valid states.",
    "--juice-validation-color-incomplete": "Shared color for incomplete states.",
    "--color-border": "Shared border color.",
    "--color-surface": "Shared surface background color.",
    "--color-focus-ring": "Shared focus outline color.",
    "--color-input-background": "Shared input background color.",
    "--input-height": "Height of the native input area.",
    "--input-padding": "Inner padding of the input wrapper.",
    "--input-text-indent": "Left text indent inside the input.",
    "--validation-color": "Color of validation messages.",
    "--input-control-size": "Computed full control size.",
    "--input-bgcolor": "Base background of the input wrapper.",
    "--input-color": "Text color inside the input wrapper.",
    "--input-border": "Border of the input wrapper.",
    "--input-border-radius": "Corner radius of the input wrapper.",
    "--input-button-bgcolor": "Background color of form buttons.",
    "--input-button-color": "Text and icon color of form buttons.",
    "--selected-option-bg": "Background of the selected option in custom select mode.",
    "--selected-option-color": "Text color of the selected option in custom select mode.",
    "--select-arrow-size": "Size of the select dropdown arrow.",
    "--select-arrow-color": "Color of the select dropdown arrow.",
    "--select-arrow-max-width": "Maximum width of the select dropdown arrow.",
    "--input-help-color": "Color of help text."
};

export const INTERNAL_CSS_VARIABLES = new Set([
    "--angle-deg",
    "--channel-track",
    "--color",
    "--color-value",
    "--colorstops-gradient",
    "--index",
    "--input-code-length",
    "--input-image-aspect",
    "--input-status-ring-dash",
    "--juice-group-start-gap",
    "--layout-column",
    "--layout-columns",
    "--palette-swatch-size",
    "--picker-hue",
    "--picker-saturation",
    "--picker-value",
    "--popover-left",
    "--position",
    "--position-x",
    "--position-y",
    "--s",
    "--swatch-color",
    "--value"
]);

export const FORM_COMPONENT_META = {
    "form-info": {
        valueInput:
            "No form value. The `for` attribute points to a form (otherwise the component binds to the nearest form); `description`, `error`, `warning`, and `message` set displayed text.",
        valueOutput:
            "No value. Shows form progress, field status, and validation messages for the bound form.",
        cssVariables: {
            "--field-status-color": "Color of field status indicators in the checklist.",
            "--form-accent-color": "Accent color of the toggle button and status highlights.",
            "--form-font-family": "Font family of the form info panel.",
            "--form-label-color": "Color of field labels in the checklist.",
            "--input-bgcolor": "Background of the summary panel and popover.",
            "--input-border": "Border of the summary panel and popover.",
            "--input-border-radius": "Corner radius of the summary panel.",
            "--input-color": "Text color of the progress summary.",
            "--input-control-size": "Minimum height of the summary row.",
            "--juice-validation-color-incomplete": "Color for incomplete field states.",
            "--juice-validation-color-invalid": "Color for invalid field states.",
            "--juice-validation-color-valid": "Color for complete field states."
        }
    },
    "input-angle": {
        valueInput:
            "String with a number and an optional angle unit: `deg`, `rad`, `turn`, or `grad` (for example `90deg` or `1.5rad`). A plain number uses the `unit` attribute, which defaults to `deg`.",
        valueOutput:
            "String with the angle in the selected unit and up to 4 decimals, normalized to 0–360° (for example `90deg`). The form submits the same string.",
        inheritsInput: true,
        cssVariables: {
            "--form-angle-outer-size": "Width of the angle dial (default `100%`).",
            "--form-angle-outer-border": "Border of the angle dial (default `2px solid #b7c3cf`).",
            "--form-accent-color": "Color of the dial arm and handle.",
            "--form-angle-center-border": "Border of the dial center hub.",
            "--form-angle-center-size": "Size of the dial center hub (default `10px`).",
            "--form-angle-center-background": "Background color of the dial center hub."
        }
    },
    "input-button": {
        valueInput:
            "No form value. The `value` attribute is a string mirrored to the inner button. `name`, `type` (`button`, `submit`, or `reset`), and `action` (event identifier) configure the button.",
        valueOutput:
            "No `.value` property. Emits `input-button-click` with `detail: { action, name, value, label, source }` and, when `action` is set, `input-button-action` with the same detail. A `submit` button calls `requestSubmit()` on its form; a `reset` button resets the form.",
        cssVariables: {
            "--input-border-radius": "Corner radius of the button.",
            "--form-input-border-radius": "Corner radius used by the button (fallback `0.3em`).",
            "--input-height": "Base height of the button.",
            "--input-padding": "Inner padding used to compute button height.",
            "--input-button-bgcolor": "Button background color.",
            "--input-button-color": "Button text and icon color."
        }
    },
    "input-buttonbar": {
        valueInput:
            "No form value. Contains slotted `<button>` or `<input-button>` children; `label`, `label-placement`, `bgcolor`, `color`, and `bordercolor` configure the group.",
        valueOutput:
            "No `.value` property. Child buttons keep their own click, submit, and reset behavior.",
        cssVariables: {
            "--form-border-radius": "Corner radius of the first and last buttons.",
            "--input-buttonbar-button-bgcolor": "Default background color of slotted buttons.",
            "--input-buttonbar-button-color": "Default text color of slotted buttons.",
            "--input-buttonbar-active-button-bgcolor": "Background of active (`aria-pressed=\"true\"`) buttons.",
            "--input-buttonbar-active-button-color": "Text color of active buttons.",
            "--input-buttonbar-bgcolor": "Background of the button bar container.",
            "--input-buttonbar-border-color": "Outer border and divider color.",
            "--input-buttonbar-label-padding": "Padding of the bar label.",
            "--input-buttonbar-label-bgcolor": "Background of the bar label.",
            "--input-buttonbar-label-color": "Text color of the bar label.",
            "--input-buttonbar-label-font-weight": "Font weight of the bar label."
        }
    },
    "input-checkbox": {
        valueInput:
            "Boolean `checked` state (from the `checked` attribute or `.checked` property) plus a string `value` attribute (the value submitted when checked; defaults to `on`).",
        valueOutput:
            "`.value` returns the checkbox value string; `.checked` returns a boolean. The form submits `name=value` when checked and omits the field when unchecked.",
        inheritsInput: true,
        cssVariables: {
            "--bgcolor": "Checked-state background/accent override.",
            "--checkcolor": "Checkmark color override.",
            "--check-color": "Checkmark stroke color.",
            "--checked-border-color": "Border color when the checkbox is checked."
        }
    },
    "input-code": {
        valueInput:
            "String of characters. `characters` restricts each position to `numeric`, `alpha`, or `alphanumeric` (or a mask such as `\\a\\d\\d\\d\\d\\d`); `length` or `digits` sets the number of cells (1–12, default 6).",
        valueOutput:
            "String with the entered characters concatenated in cell order, sanitized to the allowed character pattern. The form submits the same string.",
        inheritsInput: true,
        cssVariables: {
            "--input-margin-bottom": "Bottom margin of the host element.",
            "--input-code-size": "Width of each code cell (default `3.5rem`).",
            "--input-code-gap": "Gap between code cells.",
            "--input-code-height": "Height of each code cell (default `3.75rem`).",
            "--input-code-border": "Border of each code cell.",
            "--input-code-border-radius": "Corner radius of each code cell.",
            "--input-code-bgcolor": "Background of each code cell.",
            "--input-code-color": "Text color of each code cell.",
            "--input-code-font-size": "Font size of code characters.",
            "--input-code-focus-color": "Border and outline color of the focused cell.",
            "--form-accent-color": "Fallback focus accent color.",
            "--input-code-complete-color": "Border color of a filled cell.",
            "--juice-validation-color-valid": "Fallback valid color.",
            "--input-code-invalid-color": "Border color of an invalid code input.",
            "--juice-validation-color-invalid": "Fallback invalid color.",
            "--color-border": "Fallback border color for code cells."
        }
    },
    "input-color": {
        valueInput:
            "Color string in `hex`, `cmyk()`, `rgb()`/`rgba()`, `hsl()`/`hsla()`, or `hsb()`. Invalid input falls back to `#000000`.",
        valueOutput:
            "Color string in the format set by the `format` attribute: `hex` (default), `cmyk`, `rgb`, `rgba`, `hsl`, `hsla`, or `hsb`. The form submits the same string.",
        inheritsInput: true
    },
    "input-color-picker": {
        valueInput:
            "Color string in `hex` (3 or 6 digits), `cmyk()`, `rgb()`/`rgba()`, `hsl()`/`hsla()`, or `hsb()`. Invalid input falls back to `#000000`.",
        valueOutput:
            "Color string in the active format: `hex` (default), `cmyk`, `rgb`, `rgba`, `hsl`, `hsla`, or `hsb`. `format` sets the active format and `formats` limits the available formats. The form submits the same string.",
        inheritsInput: true
    },
    "input-color-palette": {
        valueInput:
            "Hex color string (for example `#2563eb`). The `hex`, `rgb`, and `hsb` attributes and the `options` array of hex colors choose or seed the value.",
        valueOutput:
            "Hex color string in `#rrggbb` form. Emits `style-guide:change` with `detail: { value }`. The form submits the same hex string.",
        inheritsInput: true
    },
    "input-colorstops": {
        valueInput:
            "JSON array string of stop objects: `[{\"color\":\"#rrggbb\",\"position\":0}, ...]`. `position` is a number from 0 to 100. Missing or invalid input uses the default three-stop gradient.",
        valueOutput:
            "JSON string of the stop array, sorted by position and normalized to `{ color, position }` objects. The form submits this JSON string.",
        inheritsInput: true
    },
    "input-dial": {
        valueInput:
            "Number or numeric string clamped to `min`/`max` and rounded to `step` with `decimals` precision. Default bounds are `0`–`100`; without `min`, `max`, or a start/end gap, the dial uses multi-turn mode where `rotation-value` sets the units per full turn.",
        valueOutput:
            "Numeric string in the rounded value (for example `45` or `12.5`). Emits `value-changed` with `detail: { value }`. The form submits the same string.",
        inheritsInput: true,
        cssVariables: {
            "--jform-dial-progress": "Color of the progress ring and active tick marks.",
            "--dial-knob-fill": "Fill color of the dial knob."
        }
    },
    "input-direction": {
        valueInput:
            "Object `{ x, y, z }` or string with at least 3 numbers (for example `0,0.4,-1`). The vector is normalized to a unit direction. `default-x`, `default-y`, and `default-z` provide fallback values (default z is `-1`).",
        valueOutput:
            "`.value` is a normalized `\"x,y,z\"` string with up to 4 decimals. With a `name`, the form submits `name[x]`, `name[y]`, and `name[z]` as `FormData`; without a name it submits the string.",
        inheritsInput: true,
        cssVariables: {
            "--direction-sphere-bg": "Background of the direction sphere.",
            "--direction-sphere-stroke": "Outline color of the sphere.",
            "--direction-x-ring-color": "Color of the X-axis ring.",
            "--direction-y-ring-color": "Color of the Y-axis ring.",
            "--direction-z-ring-color": "Color of the Z-axis ring.",
            "--direction-line-color": "Color of the direction line.",
            "--direction-marker-fill": "Fill color of the endpoint marker.",
            "--direction-marker-stroke": "Stroke color of the endpoint marker.",
            "--direction-display-color": "Text color of the axis readout."
        }
    },
    "input-fieldset": {
        valueInput:
            "No value. Groups child form fields; `label`, `description`, `disabled`, and `layout-span` attributes configure the group.",
        valueOutput:
            "No `.value`. Child controls keep their own values and form submission; `disabled` disables the grouped controls.",
        cssVariables: {
            "--input-label-fontsize": "Font size of the fieldset legend.",
            "--input-label-fontweight": "Font weight of the fieldset legend.",
            "--input-border": "Border of the fieldset.",
            "--input-fieldset-description-color": "Text color of the fieldset description.",
            "--input-fieldset-description-fontsize": "Font size of the fieldset description.",
            "--juice-forms-gap": "Gap used inside the fieldset layout."
        }
    },
    "input-file": {
        valueInput:
            "File selection from the native file picker. `accept` filters file types and `multiple` allows more than one file. Only an empty value can clear the selection through `.value`.",
        valueOutput:
            "`.value` returns the selected file names joined with commas (or `\"\"`). The form submits the selected `File` for a single file, or a `FormData` with one `name` entry per file when `multiple` is set. Emits `input-button-click` with `detail: { name, value, label, source }`.",
        cssVariables: {
            "--input-border-radius": "Corner radius of the trigger button.",
            "--input-button-bgcolor": "Background color of the trigger button.",
            "--input-button-color": "Text and icon color of the trigger button.",
            "--input-control-size": "Height used for the file trigger button (computed control size)."
        }
    },
    "input-font": {
        valueInput:
            "CSS font-family string matched against option values, for example `\"Roboto\", sans-serif`. Options come from the `endpoint` JSON payload (`fonts: [{ family, category }]`) or a static `options` attribute.",
        valueOutput:
            "Selected CSS font-family string, for example `\"Roboto\", sans-serif`. The form submits the same string.",
        inheritsInput: true,
        inheritsFrom: "input-select"
    },
    "input-image": {
        valueInput:
            "Image file selected through the file picker (`accept` defaults to `image/*`), or a `src` URL/data URL to display an image without a file. The `value` attribute is the selected file name; setting `.value` to an empty string clears the selection.",
        valueOutput:
            "`.value` returns the selected file name string (or `\"\"`); `.file` returns the `File` object. The form submits the selected `File` object. The canvas exposes `toDataURL()`, `toBlob()`, `getImageData()`, `getPixel()`, and `getPixelColors()` for image output.",
        inheritsInput: true,
        cssVariables: {
            "--input-image-bg": "Background of the image canvas.",
            "--input-border": "Border of the image canvas.",
            "--input-border-radius": "Corner radius of the canvas and button.",
            "--input-button-bgcolor": "Background of the choose-image button.",
            "--input-button-color": "Text color of the choose-image button.",
            "--form-description-color": "Color of the file name text."
        }
    },
    "input-json": {
        valueInput:
            "JSON string, object, or array. The root must be an object or array; a primitive root becomes `{}`. Invalid JSON falls back to `{}`. `.json` also accepts an object or array.",
        valueOutput:
            "`.value` and form submission are a compact JSON string of the root object or array. `.json` returns the live object or array; `input` and `change` events carry `detail: { value }` with the parsed root.",
        inheritsInput: true,
        cssVariables: {
            "--input-border-radius": "Corner radius of the JSON editor and buttons.",
            "--input-button-color": "Text color of editor buttons.",
            "--input-button-bgcolor": "Background color of editor buttons."
        }
    },
    "input-number": {
        valueInput:
            "Number or numeric string. `decimals` limits fractional digits; empty or non-numeric input becomes `\"\"`. `min`, `max`, `step`, and `units` configure validation, stepping, and display.",
        valueOutput:
            "Numeric string normalized from the entered value (rounded to `decimals` when set), for example `12.5`. The form submits the same string.",
        inheritsInput: true,
        cssVariables: {
            "--input-padding": "Inner spacing of the native numeric input.",
            "--input-height": "Height used for stepper and label alignment.",
            "--form-accent-color": "Hover accent color for step controls.",
            "--input-border-color": "Divider border color for `label-placement=\"before:native\"`."
        }
    },
    "input-palette": {
        valueInput:
            "Color selected from the palette. By default values are hex strings (`#rrggbb`); with `value-format=\"variable\"` values are CSS variable references (`var(--color-name)`). Palette entries are read from CSS custom properties that start with `palette-prefix` (default `--color-`) in `palette-selector` (default `:root`).",
        valueOutput:
            "Hex color string by default, or `var(--name)` when `value-format=\"variable\"`. The form submits the same string.",
        inheritsInput: true,
        cssVariables: {
            "--color-border": "Border color of the palette container.",
            "--form-border-radius": "Corner radius of the palette container.",
            "--color-surface": "Background color of the palette container.",
            "--color-focus-ring": "Outline color of the selected or focused swatch."
        }
    },
    "input-password": {
        valueInput:
            "Text string. The `complexity` attribute (`0`, `1`, or `2`) selects validation rules; it does not change the value format.",
        valueOutput:
            "String with the entered password text (unmasked value). The form submits the same string.",
        inheritsInput: true,
        cssVariables: {
            "--password-guage-gap": "Gap between strength gauge segments.",
            "--password-guage-height": "Height of each strength gauge segment.",
            "--password-guage-track": "Background color of unfilled gauge segments.",
            "--password-guage-weak": "Filled segment color for a weak password.",
            "--password-guage-medium": "Filled segment color for a medium password.",
            "--password-guage-strong": "Filled segment color for a strong password."
        }
    },
    "input-position": {
        valueInput:
            "No form value. Set the marker position with numeric `x` and `y` attributes or properties (percentage 0–100, default 50) and add `active` to show the marker. Dragging updates `x` and `y` within the containing block.",
        valueOutput:
            "No `.value`. Dragging updates the `x` and `y` attributes and emits `position-drag` with `detail: { clientX, clientY, pointerId }`.",
        cssVariables: {
            "--position-z-index": "Stacking order of the marker.",
            "--position-marker-size": "Width and height of the marker.",
            "--position-marker-border": "Border of the marker.",
            "--position-marker-radius": "Corner radius of the marker.",
            "--position-marker-bg": "Background color of the marker.",
            "--position-marker-shadow": "Box shadow of the marker.",
            "--position-marker-cross-bg": "Color of the crosshair lines.",
            "--position-marker-cross-length": "Length of the crosshair lines.",
            "--position-marker-cross-width": "Thickness of the crosshair lines."
        }
    },
    "input-radio": {
        valueInput:
            "Boolean `checked` state (from the `checked` attribute or `.checked` property) plus a string `value` attribute (the value submitted when selected). Radios with the same `name` are mutually exclusive.",
        valueOutput:
            "`.value` returns the radio value string; `.checked` returns a boolean. The form submits `name=value` for the checked radio and omits unchecked radios.",
        inheritsInput: true,
        cssVariables: {
            "--bgcolor": "Accent color of the checked radio.",
            "--checkcolor": "Color of the checked indicator.",
            "--input-radio-size": "Width and height of the radio control.",
            "--input-radio-width": "Width of the radio control.",
            "--input-radio-height": "Height of the radio control."
        }
    },
    "input-range": {
        valueInput:
            "Number or numeric string. Dragging or typing clamps to `min`/`max` (defaults `0`–`100`) and snaps to `step` (default `1`).",
        valueOutput:
            "Numeric string formatted with fixed `precision` decimals (default 2), for example `25.00`. The form submits the same string.",
        inheritsInput: true,
        cssVariables: {
            "--form-primary-color": "Color of the range marker."
        }
    },
    "input-rotation": {
        valueInput:
            "Object `{ x, y, z }` or string with at least 3 numbers (for example `0,0,0`), interpreted as Euler angles in radians. `default-x`, `default-y`, and `default-z` provide fallback values (default `0`).",
        valueOutput:
            "`.value` is an `\"x,y,z\"` Euler-radian string with up to 4 decimals. With a `name`, the form submits `name[x]`, `name[y]`, and `name[z]` as `FormData`; without a name it submits the string.",
        inheritsInput: true,
        cssVariables: {
            "--rotation-sphere-bg": "Background of the rotation sphere.",
            "--rotation-sphere-stroke": "Outline color of the sphere.",
            "--rotation-x-ring-color": "Color of the X-axis ring.",
            "--rotation-y-ring-color": "Color of the Y-axis ring.",
            "--rotation-z-ring-color": "Color of the Z-axis ring.",
            "--rotation-line-color": "Color of the rotation line.",
            "--rotation-marker-fill": "Fill color of the endpoint marker.",
            "--rotation-marker-stroke": "Stroke color of the endpoint marker.",
            "--rotation-display-color": "Text color of the axis readout."
        }
    },
    "input-select": {
        valueInput:
            "Option value string (the `value` of the matching `<option>`, `<select-option>`, or options item). With `editable`, a custom string value is also accepted. `options` accepts JSON, a CSV/colon list, or an object path.",
        valueOutput:
            "Selected option value string; custom mode also reflects it on the `value` attribute. Native mode returns the native `<select>` value. The form submits the selected value string.",
        inheritsInput: true,
        cssVariables: {
            "--form-select-option-*": "Option list item layout, colors, and states.",
            "--form-select-bar-option-*": "Select-bar option layout, padding, border, and icon alignment.",
            "--form-select-bar-compact-option-*": "Compact select-bar option sizing, alignment, and padding.",
            "--form-select-description-*": "Selected-option description text styling.",
            "--form-select-edit-color": "Text color of the custom-value edit field.",
            "--form-select-edit-tab-border": "Border of the custom-value edit field.",
            "--form-select-options-z-index": "Stacking order of the options list.",
            "--form-select-options-max-height": "Maximum height of the options list before scrolling.",
            "--form-select-options-width": "Width of the options list.",
            "--select-arrow-size": "Size of the dropdown arrow.",
            "--select-arrow-color": "Color of the dropdown arrow.",
            "--select-arrow-max-width": "Maximum width of the dropdown arrow.",
            "--selected-option-bg": "Background of the selected option in custom mode.",
            "--selected-option-color": "Text color of the selected option in custom mode."
        }
    },
    "select-option": {
        valueInput:
            "String from the `value` attribute, or the `label` attribute or inner text when `value` is absent.",
        valueOutput: "`.value` returns the option value string. Used as an option inside `<input-select>`.",
        sourceVars: false,
        cssVariables: {
            "--form-select-option-display": "Display mode of the option row.",
            "--form-select-option-align": "Cross-axis alignment of option content.",
            "--form-select-option-justify": "Main-axis alignment of option content.",
            "--form-select-option-gap": "Gap between the option icon and label.",
            "--form-select-option-width": "Width of the option row.",
            "--form-select-option-icon-align": "Cross-axis alignment of the icon slot.",
            "--form-select-option-icon-justify": "Main-axis alignment of the icon slot.",
            "--form-select-option-icon-slot-width": "Width of the icon slot.",
            "--form-select-option-icon-slot-height": "Height of the icon slot.",
            "--form-select-option-icon-width": "Width of the option icon.",
            "--form-select-option-icon-height": "Height of the option icon.",
            "--form-select-option-icon-display": "Display mode of the icon slot when an icon exists.",
            "--form-select-option-icon-content-display": "Display mode of the icon content.",
            "--form-select-option-icon-color": "Icon color.",
            "--form-select-option-icon-bg": "Icon background color for icon classes.",
            "--form-select-option-icon-selected-color": "Icon color when the option is selected.",
            "--form-select-option-icon-selected-bg": "Icon background when the option is selected.",
            "--form-select-option-icon-fit": "Object-fit of the icon image."
        }
    },
    "input-status": {
        valueInput:
            "No form value. The `state` attribute accepts `loading`, `info`, `warning`, `error`/`x`, `success`, or an empty value for idle; `size`, `fill`, `icon-only`, `colored`, and `color` change presentation.",
        valueOutput: "No value. Shows the visual status for the current `state`."
    },
    "input-style": {
        valueInput:
            "JSON string of CSS declarations with property/value pairs, or a style object through `.styleObject`. Camel-case names are converted to kebab-case; custom properties (`--*`) and unsupported values are dropped.",
        valueOutput:
            "JSON string of the normalized CSS declaration map, for example `{\"color\":\"#fff\"}`. `.styleObject` returns the map, `.cssText` returns CSS text, and the form submits the JSON string.",
        inheritsInput: true,
        cssVariables: {
            "--color-border": "Border color of editor controls and sections.",
            "--color-surface": "Background of buttons and sections.",
            "--form-label-color": "Text color of field labels.",
            "--color-input-background": "Background of editor inputs."
        }
    },
    "input-text": {
        valueInput:
            "Text string from the `value` attribute or `.value` property; numbers and `null` are converted to strings. The `format` attribute can apply formatters such as `trim`.",
        valueOutput:
            "String from the native text input, after any configured formatting. The form submits the same string.",
        inheritsInput: true,
        cssVariables: {
            "--input-padding": "Inner spacing of the text input."
        }
    },
    "input-textarea": {
        valueInput:
            "Text string from the `value` attribute or `.value` property, including line breaks.",
        valueOutput:
            "String from the native textarea, including line breaks. The form submits the same string.",
        inheritsInput: true,
        cssVariables: {
            "--input-textarea-indent": "Left text indent inside the textarea."
        }
    },
    "input-vector": {
        valueInput:
            "Object `{ x, y, z }` or string with at least 3 numbers (for example `0,1,0`). Values are normalized to a unit vector unless `normalize=\"false\"`. `default-x`, `default-y`, and `default-z` provide fallback values. `dimentions` sets the number of visible axis inputs (2, 3, or 4).",
        valueOutput:
            "Comma-separated axis values for the rendered dimensions, for example `0,1` in 2D or `0,1,0` in 3D, rounded to 4 decimals. The form submits this string.",
        inheritsInput: true
    },
    "input-wysiwyg": {
        valueInput:
            "HTML string set through the `value` attribute or property, the editable content, or the HTML source mode. `tools` configures toolbar buttons; `length-basis=\"text\"` (default) or `html` controls how length limits are measured.",
        valueOutput:
            "HTML string of the editor content (`innerHTML`). The form submits the same HTML string. Length validation measures text or HTML according to `length-basis`.",
        inheritsInput: true,
        cssVariables: {
            "--wysiwyg-tool-bg": "Background of toolbar buttons.",
            "--wysiwyg-tool-active-bg": "Background and border color of active toolbar buttons.",
            "--wysiwyg-code-bg": "Background of the code toolbar button.",
            "--wysiwyg-source-bg": "Background of the HTML source editor.",
            "--form-guidance-color": "Color of guidance text.",
            "--juice-validation-color-invalid": "Color of invalid-state text.",
            "--input-border": "Border of the toolbar and editor.",
            "--input-bgcolor": "Background of the toolbar and editor."
        }
    },
    "juice-form": {
        valueInput:
            "No value. Wraps slotted fields in an internal native form. `method`, `action`, `enctype`, and `novalidate` are forwarded; the `form-info` attribute adds a status block.",
        valueOutput:
            "No `.value`. Exposes `elements`; contained fields submit through the internal native form.",
        cssVariables: {
            "--input-height": "Height measured from a native input, then inherited by controls in the form."
        }
    },
    "juice-forms": {
        valueInput:
            "No value. Wraps child fields in an internal native `<form>` and forwards form attributes such as `method`, `action`, and `novalidate`.",
        valueOutput:
            "No `.value`. Exposes `form`, `elements`, and `length`; child fields submit through the internal form.",
        cssVariables: {
            "--juice-forms-gap": "Grid gap between fields.",
            "--layout-columns": "Active responsive column count.",
            "--layout-column": "Resolved `grid-column` value for each field.",
            "--juice-group-start-gap": "Extra top margin before a new field group.",
            "--juice-form-actions-gap": "Gap between action buttons."
        }
    },
    "option-group": {
        valueInput:
            "Child `<option>` elements. Each option's `value` (or its text when `value` is absent) becomes the value of the generated radio or checkbox control; `selected` sets the initial checked state. `mode` (`radio` default, or `checkbox`), `name`, `disabled`, and `label` configure the group.",
        valueOutput:
            "No `.value` on the group. Generated controls submit their values with the group `name`; changes sync the `selected` attribute back to the matching source `<option>`, and the group re-emits `input` and `change`.",
        cssVariables: {
            "--form-label-weight": "Font weight of the group label.",
            "--form-label-color": "Text color of the group label."
        }
    }
};
