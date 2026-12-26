/**
 * @file vite.config.ts
 *
 * @version 1.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Vite build and dev server configuration for the Porto 1:1 static city app.
 *
 * @description
 * Wires the Svelte preprocessor, splits three and Svelte code into separate vendor chunks for
 * long-lived browser caching, and sets the chunk size warning limit for the production build.
 *
 * @since 08/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS

import { defineConfig } from 'vite';
import { svelte, vitePreprocess } from '@sveltejs/vite-plugin-svelte';

// ---------- CONFIGURATION

export default defineConfig({
  plugins: [
    svelte({
      configFile: false,
      preprocess: vitePreprocess(),
    }),
  ],
  build: {
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-vendor', test: /node_modules[\\/]three[\\/]/ },
            { name: 'svelte-vendor', test: /node_modules[\\/]svelte[\\/]/ },
          ],
        },
      },
    },
  },
});
