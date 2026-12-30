# Manifest-Generator

Offline `manifest.json` generator for Minecraft Bedrock Behavior Packs and Resource Packs.

## Features

- Behavior Pack, Resource Pack, and Script API BP presets.
- Header fields: name, description, UUID, version, minimum engine version.
- Dynamic modules list (`data`, `resources`, `script`) with UUID, version, description, and script `language` / `entry`.
- Dynamic dependencies list: pack UUID dependency or script module dependency (`@minecraft/server`, `@minecraft/server-ui`, etc.).
- Optional metadata: authors, license, URL.
- Optional `script_eval` capability.
- `format_version` 1 or 2.
- Live JSON preview, validation warnings, copy JSON, download `manifest.json`.
- Import an existing `manifest.json` to edit it.
- Everything runs locally in the browser; no uploads.

## Files

- `index.html` — browser UI
- `style.css` — styles
- `generator.js` — pure manifest generator/parser/validator (browser + Node.js)
- `app.js` — browser UI logic
- `.github/workflows/static.yml` — GitHub Pages deployment

## GitHub Pages

https://nperma.github.io/Manifest-Generator/

## Node.js usage

```js
const MG = require("./generator.js");

const state = MG.defaultState("script");
const manifest = MG.buildManifest(state);
console.log(JSON.stringify(manifest, null, 2));
```

You can also import an existing manifest:

```js
const state = MG.parseManifest(existingJsonString);
const warnings = MG.validateState(state);
```
