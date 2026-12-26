/**
 * @file eslint.config.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Flat ESLint configuration for TypeScript and Svelte sources.
 *
 * @description
 * Applies the JavaScript, TypeScript, and Svelte recommended rule sets with browser and Node
 * globals, ignores build output and pre-baked data, and parses Svelte files with vitePreprocess.
 *
 * @since 08/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS

import { defineConfig } from 'eslint/config';
import js from '@eslint/js';
import ts from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import globals from 'globals';

// ---------- CONFIGURATION

export default defineConfig(
  {
    ignores: ['dist/**', 'public/data/**'],
  },
  js.configs.recommended,
  ...ts.configs.recommended,
  ...svelte.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
  },
  {
    files: ['**/*.svelte', '**/*.svelte.ts'],
    languageOptions: {
      parserOptions: {
        extraFileExtensions: ['.svelte'],
        parser: ts.parser,
        svelteConfig: {
          preprocess: vitePreprocess(),
        },
      },
    },
  },
  {
    rules: {
      'no-undef': 'off',
    },
  }
);
