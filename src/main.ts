/**
 * @file main.ts
 *
 * @version 1.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Svelte 5 application mount entrypoint for Porto 1:1.
 *
 * @description
 * Imports global application styles and mounts the root App component into the #app container.
 * Applies the device texture budget before any procedural materials are created.
 *
 * @since 09/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS
import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';
import { getDeviceProfile } from './state/deviceProfile.ts';
import { configureTextureBudget } from './world/materials/canvasUtils.ts';

// ---------- PUBLIC API / EXPORTS

const profile = getDeviceProfile();
configureTextureBudget(profile.textureScale, profile.maxTextureSize, profile.anisotropy);

const target = document.getElementById('app');
if (!target) {
  throw new Error('Missing #app root element');
}

const app = mount(App, { target });

export default app;
