/*!
 * Minecraft Bedrock Manifest Generator
 * Pure generator/parser logic. Works in browser (window.ManifestGenerator)
 * and Node.js (module.exports).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ManifestGenerator = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function uuid() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (ch) {
      const r = (Math.random() * 16) | 0;
      const v = ch === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function isValidUuid(value) {
    return UUID_RE.test(String(value || "").trim());
  }

  function toInt(value, fallback) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    const integer = Math.floor(number);
    return integer < 0 ? 0 : integer;
  }

  function normalizeVersion(value, fallback) {
    const source = Array.isArray(value) ? value : String(value ?? "").replace(/,/g, ".").split(".");
    const base = Array.isArray(fallback) ? fallback : [1, 0, 0];
    return [toInt(source[0], base[0]), toInt(source[1], base[1]), toInt(source[2], base[2])];
  }

  function createModule(type, overrides) {
    const module = {
      type: type || "data",
      description: "",
      uuid: uuid(),
      version: [1, 0, 0]
    };
    if (module.type === "script") {
      module.language = "javascript";
      module.entry = "scripts/main.js";
    }
    return Object.assign(module, overrides || {});
  }

  function createDependency(kind, overrides) {
    if (kind === "module") {
      return Object.assign(
        {
          kind: "module",
          module_name: "@minecraft/server",
          version: "beta"
        },
        overrides || {}
      );
    }
    return Object.assign(
      {
        kind: "uuid",
        uuid: uuid(),
        version: [1, 0, 0]
      },
      overrides || {}
    );
  }

  function defaultState(preset) {
    const state = {
      format_version: 2,
      header: {
        name: "My Add-on",
        description: "Minecraft Bedrock add-on generated with Manifest Generator",
        version: [1, 0, 0],
        min_engine_version: [1, 21, 100],
        uuid: uuid()
      },
      modules: [createModule("data")],
      dependencies: [],
      metadata: {
        authors: "",
        license: "",
        url: ""
      },
      capabilities: {
        script_eval: false
      }
    };

    if (preset === "rp") {
      state.header.name = "My Resource Pack";
      state.modules = [createModule("resources", { description: "Resource pack module" })];
    } else if (preset === "script") {
      state.header.name = "My Script Add-on";
      state.modules = [
        createModule("data", { description: "Behavior pack data" }),
        createModule("script", { description: "Script API module", entry: "scripts/main.js" })
      ];
      state.dependencies = [
        createDependency("module", { module_name: "@minecraft/server", version: "beta" }),
        createDependency("module", { module_name: "@minecraft/server-ui", version: "beta" })
      ];
      state.capabilities.script_eval = true;
    } else if (preset === "bp") {
      state.modules = [createModule("data", { description: "Behavior pack data" })];
    }

    return state;
  }

  function cleanString(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function buildManifest(state) {
    const headerSource = state.header || {};
    const header = {
      name: cleanString(headerSource.name) || "My Add-on",
      description: cleanString(headerSource.description),
      uuid: cleanString(headerSource.uuid) || uuid(),
      version: normalizeVersion(headerSource.version, [1, 0, 0]),
      min_engine_version: normalizeVersion(headerSource.min_engine_version, [1, 21, 100])
    };

    const modules = (state.modules || []).map(function (module) {
      const output = {
        type: cleanString(module.type) || "data",
        description: cleanString(module.description),
        uuid: cleanString(module.uuid) || uuid(),
        version: normalizeVersion(module.version, [1, 0, 0])
      };

      if (output.type === "script") {
        output.language = cleanString(module.language) || "javascript";
        output.entry = cleanString(module.entry) || "scripts/main.js";
      }

      if (!output.description) delete output.description;
      return output;
    });

    const dependencies = [];
    for (const dependency of state.dependencies || []) {
      if (dependency.kind === "module") {
        const moduleName = cleanString(dependency.module_name);
        if (!moduleName) continue;
        dependencies.push({
          module_name: moduleName,
          version: cleanString(dependency.version) || "beta"
        });
      } else {
        const depUuid = cleanString(dependency.uuid);
        if (!depUuid) continue;
        dependencies.push({
          uuid: depUuid,
          version: normalizeVersion(dependency.version, [1, 0, 0])
        });
      }
    }

    const manifest = {
      format_version: toInt(state.format_version, 2) === 1 ? 1 : 2,
      header: header,
      modules: modules
    };

    if (dependencies.length) manifest.dependencies = dependencies;

    const metaSource = state.metadata || {};
    const authors = cleanString(metaSource.authors)
      .split(",")
      .map(function (author) {
        return author.trim();
      })
      .filter(Boolean);
    const license = cleanString(metaSource.license);
    const url = cleanString(metaSource.url);
    const metadata = {};
    if (authors.length) metadata.authors = authors;
    if (license) metadata.license = license;
    if (url) metadata.url = url;
    if (Object.keys(metadata).length) manifest.metadata = metadata;

    if (state.capabilities && state.capabilities.script_eval) {
      manifest.capabilities = ["script_eval"];
    }

    return manifest;
  }

  function stripJsonc(source) {
    let out = "";
    let i = 0;
    let inString = false;
    const text = String(source || "");
    while (i < text.length) {
      const ch = text[i];
      if (inString) {
        out += ch;
        if (ch === "\\") {
          out += text[i + 1] || "";
          i += 2;
          continue;
        }
        if (ch === '"') inString = false;
        i++;
        continue;
      }
      if (ch === '"') {
        inString = true;
        out += ch;
        i++;
        continue;
      }
      if (ch === "/" && text[i + 1] === "/") {
        while (i < text.length && text[i] !== "\n") i++;
        continue;
      }
      if (ch === "/" && text[i + 1] === "*") {
        i += 2;
        while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i++;
        i += 2;
        continue;
      }
      out += ch;
      i++;
    }
    return out.replace(/,\s*([}\]])/g, "$1");
  }

  function parseManifest(input) {
    const text = String(input || "").replace(/^\uFEFF/, "");
    let data;
    try {
      data = JSON.parse(text);
    } catch (error) {
      data = JSON.parse(stripJsonc(text));
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Manifest must be a JSON object");
    }

    const header = data.header || {};
    const metadata = data.metadata || {};
    const state = {
      format_version: toInt(data.format_version, 2) === 1 ? 1 : 2,
      header: {
        name: cleanString(header.name) || "My Add-on",
        description: cleanString(header.description),
        version: normalizeVersion(header.version, [1, 0, 0]),
        min_engine_version: normalizeVersion(header.min_engine_version, [1, 21, 100]),
        uuid: cleanString(header.uuid) || uuid()
      },
      modules: [],
      dependencies: [],
      metadata: {
        authors: Array.isArray(metadata.authors) ? metadata.authors.join(", ") : cleanString(metadata.authors),
        license: cleanString(metadata.license),
        url: cleanString(metadata.url)
      },
      capabilities: {
        script_eval: Array.isArray(data.capabilities) && data.capabilities.includes("script_eval")
      }
    };

    const sourceModules = Array.isArray(data.modules) ? data.modules : [];
    state.modules = sourceModules.map(function (module) {
      const output = {
        type: cleanString(module.type) || "data",
        description: cleanString(module.description),
        uuid: cleanString(module.uuid) || uuid(),
        version: normalizeVersion(module.version, [1, 0, 0])
      };
      if (output.type === "script") {
        output.language = cleanString(module.language) || "javascript";
        output.entry = cleanString(module.entry) || "scripts/main.js";
      }
      return output;
    });

    const sourceDependencies = Array.isArray(data.dependencies) ? data.dependencies : [];
    state.dependencies = sourceDependencies
      .map(function (dependency) {
        if (dependency.module_name) {
          return {
            kind: "module",
            module_name: cleanString(dependency.module_name),
            version: typeof dependency.version === "string" ? dependency.version : String(dependency.version ?? "beta")
          };
        }
        if (dependency.uuid) {
          return {
            kind: "uuid",
            uuid: cleanString(dependency.uuid),
            version: normalizeVersion(dependency.version, [1, 0, 0])
          };
        }
        return null;
      })
      .filter(Boolean);

    return state;
  }

  function validateState(state) {
    const warnings = [];
    const header = state.header || {};
    if (!cleanString(header.name)) warnings.push("Header name is empty.");
    if (!isValidUuid(header.uuid)) warnings.push("Header UUID is missing or invalid.");

    const seenUuids = new Set();
    if (isValidUuid(header.uuid)) seenUuids.add(header.uuid.toLowerCase());

    if (!Array.isArray(state.modules) || state.modules.length === 0) {
      warnings.push("Add at least one module.");
    }

    (state.modules || []).forEach(function (module, index) {
      const label = "Module " + (index + 1);
      if (!isValidUuid(module.uuid)) {
        warnings.push(label + ": UUID is missing or invalid.");
      } else {
        const normalized = module.uuid.toLowerCase();
        if (seenUuids.has(normalized)) warnings.push(label + ": UUID is duplicated.");
        seenUuids.add(normalized);
      }
      if (module.type === "script") {
        if (!cleanString(module.entry)) warnings.push(label + ": script entry is empty.");
        if (!cleanString(module.language)) warnings.push(label + ": script language is empty.");
      }
    });

    (state.dependencies || []).forEach(function (dependency, index) {
      const label = "Dependency " + (index + 1);
      if (dependency.kind === "module") {
        if (!cleanString(dependency.module_name)) warnings.push(label + ": module_name is empty.");
      } else if (!isValidUuid(dependency.uuid)) {
        warnings.push(label + ": UUID is missing or invalid.");
      }
    });

    return warnings;
  }

  return {
    uuid: uuid,
    isValidUuid: isValidUuid,
    normalizeVersion: normalizeVersion,
    createModule: createModule,
    createDependency: createDependency,
    defaultState: defaultState,
    buildManifest: buildManifest,
    parseManifest: parseManifest,
    validateState: validateState
  };
});
