/**
 * @file main.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Svelte 5 application mount entrypoint for Porto 1:1.
 *
 * @description
 * Imports global application styles and mounts the root App component into the #app container.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';

// ---------- PUBLIC API / EXPORTS

const target = document.getElementById('app');
if (!target) {
  throw new Error('Missing #app root element');
}

const app = mount(App, { target });

export default app;
