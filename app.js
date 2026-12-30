/*!
 * Minecraft Bedrock Manifest Generator — browser UI
 */
(function () {
  "use strict";

  const MG = window.ManifestGenerator;
  const $ = (id) => document.getElementById(id);

  let state = MG.defaultState("bp");

  const headerName = $("header-name");
  const headerDescription = $("header-description");
  const headerUuid = $("header-uuid");
  const headerVersion = [$("header-version-0"), $("header-version-1"), $("header-version-2")];
  const headerEngine = [$("header-engine-0"), $("header-engine-1"), $("header-engine-2")];
  const metaAuthors = $("meta-authors");
  const metaLicense = $("meta-license");
  const metaUrl = $("meta-url");
  const formatVersion = $("format-version");
  const capScriptEval = $("cap-script-eval");

  const modulesEl = $("modules");
  const dependenciesEl = $("dependencies");
  const depsEmpty = $("deps-empty");
  const previewEl = $("preview");
  const warningsEl = $("warnings");
  const statusEl = $("status");

  function setStatus(message, isError) {
    statusEl.textContent = message || "";
    statusEl.className = "status" + (isError ? " error" : "");
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function syncHeaderInputs() {
    headerName.value = state.header.name || "";
    headerDescription.value = state.header.description || "";
    headerUuid.value = state.header.uuid || "";
    for (let i = 0; i < 3; i++) {
      headerVersion[i].value = state.header.version?.[i] ?? 0;
      headerEngine[i].value = state.header.min_engine_version?.[i] ?? 0;
    }
    metaAuthors.value = state.metadata?.authors || "";
    metaLicense.value = state.metadata?.license || "";
    metaUrl.value = state.metadata?.url || "";
    formatVersion.value = String(state.format_version ?? 2);
    capScriptEval.checked = !!state.capabilities?.script_eval;
  }

  function renderModules() {
    modulesEl.innerHTML = state.modules
      .map(function (module, index) {
        const isScript = module.type === "script";
        return `
          <div class="item" data-module-index="${index}">
            <div class="item-head">
              <span class="item-title">Module ${index + 1}</span>
              <button type="button" class="btn btn-small btn-danger" data-action="remove-module" data-index="${index}">Remove</button>
            </div>
            <div class="field-grid">
              <label class="field">
                <span>Type</span>
                <select data-field="type">
                  <option value="data"${module.type === "data" ? " selected" : ""}>data</option>
                  <option value="resources"${module.type === "resources" ? " selected" : ""}>resources</option>
                  <option value="script"${module.type === "script" ? " selected" : ""}>script</option>
                </select>
              </label>
              <label class="field">
                <span>Description</span>
                <input type="text" data-field="description" value="${escapeHtml(module.description)}" placeholder="Optional" />
              </label>
              <div class="field span-2">
                <span>UUID</span>
                <div class="inline">
                  <input type="text" data-field="uuid" value="${escapeHtml(module.uuid)}" spellcheck="false" />
                  <button type="button" class="btn btn-small" data-action="gen-module-uuid" data-index="${index}">Generate</button>
                </div>
              </div>
              <div class="field span-2">
                <span>Version</span>
                <div class="triple">
                  <input type="number" min="0" step="1" data-field="version-0" value="${module.version?.[0] ?? 1}" />
                  <input type="number" min="0" step="1" data-field="version-1" value="${module.version?.[1] ?? 0}" />
                  <input type="number" min="0" step="1" data-field="version-2" value="${module.version?.[2] ?? 0}" />
                </div>
              </div>
              ${
                isScript
                  ? `
              <label class="field">
                <span>Language</span>
                <input type="text" data-field="language" value="${escapeHtml(module.language || "javascript")}" />
              </label>
              <label class="field">
                <span>Entry</span>
                <input type="text" data-field="entry" value="${escapeHtml(module.entry || "scripts/main.js")}" />
              </label>`
                  : ""
              }
            </div>
          </div>`;
      })
      .join("");
  }

  function renderDependencies() {
    depsEmpty.hidden = state.dependencies.length > 0;
    dependenciesEl.innerHTML = state.dependencies
      .map(function (dep, index) {
        const isModule = dep.kind === "module";
        return `
          <div class="item" data-dep-index="${index}">
            <div class="item-head">
              <span class="item-title">Dependency ${index + 1}</span>
              <button type="button" class="btn btn-small btn-danger" data-action="remove-dep" data-index="${index}">Remove</button>
            </div>
            <div class="field-grid">
              <label class="field">
                <span>Kind</span>
                <select data-field="kind">
                  <option value="uuid"${!isModule ? " selected" : ""}>Pack UUID</option>
                  <option value="module"${isModule ? " selected" : ""}>Script module</option>
                </select>
              </label>
              ${
                isModule
                  ? `
              <label class="field">
                <span>Module name</span>
                <input type="text" data-field="module_name" value="${escapeHtml(dep.module_name)}" placeholder="@minecraft/server" spellcheck="false" />
              </label>
              <label class="field span-2">
                <span>Version string</span>
                <input type="text" data-field="module_version" value="${escapeHtml(dep.version)}" placeholder="beta or 2.0.0" spellcheck="false" />
              </label>`
                  : `
              <div class="field span-2">
                <span>UUID</span>
                <div class="inline">
                  <input type="text" data-field="uuid" value="${escapeHtml(dep.uuid)}" spellcheck="false" />
                  <button type="button" class="btn btn-small" data-action="gen-dep-uuid" data-index="${index}">Generate</button>
                </div>
              </div>
              <div class="field span-2">
                <span>Version</span>
                <div class="triple">
                  <input type="number" min="0" step="1" data-field="version-0" value="${dep.version?.[0] ?? 1}" />
                  <input type="number" min="0" step="1" data-field="version-1" value="${dep.version?.[1] ?? 0}" />
                  <input type="number" min="0" step="1" data-field="version-2" value="${dep.version?.[2] ?? 0}" />
                </div>
              </div>`
              }
            </div>
          </div>`;
      })
      .join("");
  }

  function renderAll() {
    syncHeaderInputs();
    renderModules();
    renderDependencies();
    updatePreview();
  }

  function updatePreview() {
    const manifest = MG.buildManifest(state);
    previewEl.textContent = JSON.stringify(manifest, null, 2);

    const warnings = MG.validateState(state);
    if (warnings.length) {
      warningsEl.hidden = false;
      warningsEl.innerHTML = warnings.map((warning) => `<li>${escapeHtml(warning)}</li>`).join("");
    } else {
      warningsEl.hidden = true;
      warningsEl.innerHTML = "";
    }
  }

  function parseVersionInputs(inputs) {
    return inputs.map((input) => Math.max(0, Math.floor(Number(input.value) || 0)));
  }

  // Header fields
  headerName.addEventListener("input", () => {
    state.header.name = headerName.value;
    updatePreview();
  });
  headerDescription.addEventListener("input", () => {
    state.header.description = headerDescription.value;
    updatePreview();
  });
  headerUuid.addEventListener("input", () => {
    state.header.uuid = headerUuid.value;
    updatePreview();
  });
  $("gen-header-uuid").addEventListener("click", () => {
    state.header.uuid = MG.uuid();
    headerUuid.value = state.header.uuid;
    updatePreview();
  });
  headerVersion.forEach((input) => {
    input.addEventListener("input", () => {
      state.header.version = parseVersionInputs(headerVersion);
      updatePreview();
    });
  });
  headerEngine.forEach((input) => {
    input.addEventListener("input", () => {
      state.header.min_engine_version = parseVersionInputs(headerEngine);
      updatePreview();
    });
  });

  metaAuthors.addEventListener("input", () => {
    state.metadata.authors = metaAuthors.value;
    updatePreview();
  });
  metaLicense.addEventListener("input", () => {
    state.metadata.license = metaLicense.value;
    updatePreview();
  });
  metaUrl.addEventListener("input", () => {
    state.metadata.url = metaUrl.value;
    updatePreview();
  });
  formatVersion.addEventListener("change", () => {
    state.format_version = Number(formatVersion.value) === 1 ? 1 : 2;
    updatePreview();
  });
  capScriptEval.addEventListener("change", () => {
    state.capabilities.script_eval = capScriptEval.checked;
    updatePreview();
  });

  // Modules
  $("add-module").addEventListener("click", () => {
    state.modules.push(MG.createModule("data"));
    renderModules();
    updatePreview();
  });

  modulesEl.addEventListener("input", (event) => {
    const target = event.target;
    const item = target.closest("[data-module-index]");
    if (!item) return;
    const index = Number(item.dataset.moduleIndex);
    const module = state.modules[index];
    if (!module) return;
    const field = target.dataset.field;
    if (!field) return;

    if (field === "version-0") module.version[0] = Math.max(0, Math.floor(Number(target.value) || 0));
    else if (field === "version-1") module.version[1] = Math.max(0, Math.floor(Number(target.value) || 0));
    else if (field === "version-2") module.version[2] = Math.max(0, Math.floor(Number(target.value) || 0));
    else module[field] = target.value;
    updatePreview();
  });

  modulesEl.addEventListener("change", (event) => {
    const target = event.target;
    const item = target.closest("[data-module-index]");
    if (!item) return;
    const index = Number(item.dataset.moduleIndex);
    const module = state.modules[index];
    if (!module) return;
    if (target.dataset.field === "type") {
      module.type = target.value;
      if (module.type === "script") {
        module.language = module.language || "javascript";
        module.entry = module.entry || "scripts/main.js";
      }
      renderModules();
      updatePreview();
    }
  });

  modulesEl.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const index = Number(button.dataset.index);
    if (button.dataset.action === "remove-module") {
      state.modules.splice(index, 1);
      renderModules();
      updatePreview();
    } else if (button.dataset.action === "gen-module-uuid") {
      const module = state.modules[index];
      if (!module) return;
      module.uuid = MG.uuid();
      const input = button.closest(".inline")?.querySelector('input[data-field="uuid"]');
      if (input) input.value = module.uuid;
      updatePreview();
    }
  });

  // Dependencies
  $("add-dep-uuid").addEventListener("click", () => {
    state.dependencies.push(MG.createDependency("uuid"));
    renderDependencies();
    updatePreview();
  });
  $("add-dep-module").addEventListener("click", () => {
    state.dependencies.push(MG.createDependency("module"));
    renderDependencies();
    updatePreview();
  });

  dependenciesEl.addEventListener("input", (event) => {
    const target = event.target;
    const item = target.closest("[data-dep-index]");
    if (!item) return;
    const index = Number(item.dataset.depIndex);
    const dep = state.dependencies[index];
    if (!dep) return;
    const field = target.dataset.field;
    if (!field) return;

    if (field === "version-0") dep.version[0] = Math.max(0, Math.floor(Number(target.value) || 0));
    else if (field === "version-1") dep.version[1] = Math.max(0, Math.floor(Number(target.value) || 0));
    else if (field === "version-2") dep.version[2] = Math.max(0, Math.floor(Number(target.value) || 0));
    else if (field === "module_version") dep.version = target.value;
    else dep[field] = target.value;
    updatePreview();
  });

  dependenciesEl.addEventListener("change", (event) => {
    const target = event.target;
    const item = target.closest("[data-dep-index]");
    if (!item) return;
    const index = Number(item.dataset.depIndex);
    const dep = state.dependencies[index];
    if (!dep) return;
    if (target.dataset.field === "kind") {
      if (target.value === "module") {
        state.dependencies[index] = MG.createDependency("module", {
          module_name: dep.module_name || "@minecraft/server",
          version: typeof dep.version === "string" ? dep.version : "beta"
        });
      } else {
        state.dependencies[index] = MG.createDependency("uuid", {
          uuid: MG.isValidUuid(dep.uuid) ? dep.uuid : MG.uuid(),
          version: Array.isArray(dep.version) ? dep.version : [1, 0, 0]
        });
      }
      renderDependencies();
      updatePreview();
    }
  });

  dependenciesEl.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const index = Number(button.dataset.index);
    if (button.dataset.action === "remove-dep") {
      state.dependencies.splice(index, 1);
      renderDependencies();
      updatePreview();
    } else if (button.dataset.action === "gen-dep-uuid") {
      const dep = state.dependencies[index];
      if (!dep) return;
      dep.uuid = MG.uuid();
      const input = button.closest(".inline")?.querySelector('input[data-field="uuid"]');
      if (input) input.value = dep.uuid;
      updatePreview();
    }
  });

  // Presets / reset / import
  document.querySelectorAll("[data-preset]").forEach((button) => {
    button.addEventListener("click", () => {
      state = MG.defaultState(button.dataset.preset);
      renderAll();
      setStatus(`Loaded ${button.textContent.trim()} preset.`);
    });
  });

  $("btn-reset").addEventListener("click", () => {
    state = MG.defaultState("bp");
    renderAll();
    setStatus("Reset to default Behavior Pack preset.");
  });

  $("import-file").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      state = MG.parseManifest(text);
      renderAll();
      setStatus("Manifest imported.");
    } catch (error) {
      setStatus("Import failed: " + (error?.message || error), true);
    } finally {
      event.target.value = "";
    }
  });

  // Copy / download
  $("btn-copy").addEventListener("click", async () => {
    const text = previewEl.textContent;
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied to clipboard.");
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
      setStatus("Copied to clipboard.");
    }
  });

  $("btn-download").addEventListener("click", () => {
    const text = previewEl.textContent;
    const blob = new Blob([text + "\n"], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "manifest.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatus("manifest.json downloaded.");
  });

  renderAll();
})();
