// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

/*
 * Builds the runtime plugins in plugins/<name>/index.{tsx,jsx} into
 * public/plugins/<name>/index.js and writes public/plugins/plugins.json.
 * Packages in SHARED_MODULES stay external: the app provides them at runtime.
 *
 *   yarn build:plugins
 */

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SHARED_MODULES } from './vite-plugins/sharedModules.ts';


const SRC_DIR = 'plugins';
const OUT_DIR = 'public/plugins';

const manifest: Record<string, string> = {};
readdirSync(SRC_DIR, { withFileTypes: true }).forEach(dir => {
  if (dir.isDirectory()) {
    const entry = ['index.tsx', 'index.jsx'].map(f => join(SRC_DIR, dir.name, f)).find(existsSync);
    if (entry) manifest[`${dir.name}/index.js`] = entry;
  }
});

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'grommunio-admin-web-plugin-manifest',
      closeBundle() {
        writeFileSync(join(OUT_DIR, 'plugins.json'), JSON.stringify(manifest, null, 2) + '\n');
      },
    },
  ],
  // Bundled dependencies may check it, and lib mode doesn't replace it
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  publicDir: false,
  build: {
    outDir: OUT_DIR,
    emptyOutDir: true,
    lib: {
      entry: manifest,
      formats: ['es'],
      fileName: (_format, name) => `${name}`,
    },
    rolldownOptions: {
      external: id => SHARED_MODULES.includes(id),
    },
  },
});
