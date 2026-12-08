// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

/*
 * Shares the app's own library instances with runtime plugins.
 *
 * Runtime plugins are prebuilt ES modules that keep bare imports like
 * `import { Button } from "@mui/material"`. The browser resolves those through
 * an import map in index.html, which points every shared package at a small
 * re-export module ("shim") built together with the app. Since the shim is part
 * of the app's own bundle, the plugin gets the very same React, MUI theme,
 * i18n instance and router context as the app; two copies of React would break hooks.
 */

import type { Plugin } from "vite";


// Packages plugins get from the app. Everything else, plugins bundle themselves.
// Keep in sync with what plugin authors may rely on: removing one breaks plugins.
export const SHARED_MODULES = [
  "react",
  "react/jsx-runtime",
  "react-dom",
  "@mui/material",
  "@mui/material/styles",
  // @mui/icons-material imports createSvgIcon from here
  "@mui/material/SvgIcon",
  "react-i18next",
  "react-router",
];

const PREFIX = "grommunio-shared:";
const RESOLVED_PREFIX = "\0" + PREFIX;

// e.g. "@mui/material/styles" -> "shared/mui-material-styles"
const entryName = (id: string) => "shared/" + id.replace(/^@/, "").replace("/", "-");

async function shimSource(id: string): Promise<string> {
  const ns: Record<string, unknown> = await import(id);
  const spec = JSON.stringify(id);
  // Node marks CommonJS modules with a "module.exports" key
  if ("module.exports" in ns) {
    // `export *` loses the named exports of CommonJS packages in the dev server,
    // so list them explicitly
    const names = Object.keys(ns).filter(k => k !== "default" && k !== "module.exports");
    return `import __m from ${spec};\nexport default __m;\nexport const { ${names.join(", ")} } = __m;\n`;
  }
  return `export * from ${spec};\n` + ("default" in ns ? `export { default } from ${spec};\n` : "");
}

export default function sharedModules(): Plugin {
  return {
    name: "grommunio-shared-modules",

    config(_config, { command }) {
      if (command !== "build") return;
      return {
        build: {
          rolldownOptions: {
            input: {
              index: "index.html",
              ...Object.fromEntries(SHARED_MODULES.map(id => [entryName(id), PREFIX + id])),
            },
            // Vite drops the exports of entries by default, the shims need them
            preserveEntrySignatures: "exports-only",
          },
        },
      };
    },

    resolveId(id) {
      if (id.startsWith(PREFIX) && SHARED_MODULES.includes(id.slice(PREFIX.length))) {
        return RESOLVED_PREFIX + id.slice(PREFIX.length);
      }
    },

    load(id) {
      if (id.startsWith(RESOLVED_PREFIX)) return shimSource(id.slice(RESOLVED_PREFIX.length));
    },

    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        const imports: Record<string, string> = {};
        if (ctx.bundle) {
          // Build: hashed shim files, relative to <base>
          const bundle = ctx.bundle;
          for (const id of SHARED_MODULES) {
            const chunk = Object.values(bundle)
              .find(c => c.type === "chunk" && c.isEntry && c.name === entryName(id));
            if (!chunk) throw new Error(`Shared module shim for "${id}" was not built`);
            imports[id] = "./" + chunk.fileName;
          }
          // After <base>, which relative import map URLs resolve against
          const tag = `<script type="importmap">${JSON.stringify({ imports })}</script>`;
          return /<base[^>]*>/.test(html) ?
            html.replace(/<base[^>]*>/, m => m + "\n    " + tag) :
            html.replace(/<head[^>]*>/, m => m + "\n    " + tag);
        }
        // Dev server: virtual modules, absolute URLs. Prepended so the map comes
        // before Vite's client script: browsers may ignore maps after a module script
        for (const id of SHARED_MODULES) imports[id] = "/@id/__x00__" + PREFIX + id;
        return [{
          tag: "script",
          attrs: { type: "importmap" },
          children: JSON.stringify({ imports }),
          injectTo: "head-prepend",
        }];
      },
    },
  };
}
