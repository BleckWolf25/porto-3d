import { defineConfig } from 'eslint/config';
import js from '@eslint/js';
import ts from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import globals from 'globals';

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
