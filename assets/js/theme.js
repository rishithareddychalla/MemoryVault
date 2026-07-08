/* assets/js/theme.js */

import { getSettings, saveSettings } from './storage.js';

/**
 * Initializes theme and accent settings on page load
 */
export function initTheme() {
  const settings = getSettings();
  
  // 1. Apply Light/Dark/Auto theme
  applyThemeMode(settings.theme);

  // 2. Apply Custom Accent Color
  if (settings.accentColor) {
    applyAccentColor(settings.accentColor);
  }

  // 3. Listen to system preference changes if auto
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  darkQuery.addEventListener('change', () => {
    const currentSettings = getSettings();
    if (currentSettings.theme === 'auto') {
      applyThemeMode('auto');
    }
  });
}

/**
 * Applies Light, Dark, or System Auto themes
 */
export function applyThemeMode(theme) {
  const root = document.documentElement;
  
  if (theme === 'auto') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
  } else {
    root.setAttribute('data-theme', theme);
  }
}

/**
 * Saves and applies theme selection
 */
export function saveThemeMode(theme) {
  const settings = getSettings();
  settings.theme = theme;
  saveSettings(settings);
  applyThemeMode(theme);
  
  // Re-trigger charts rendering to match colors if active
  window.dispatchEvent(new CustomEvent('themeChanged', { detail: theme }));
}

/**
 * Sets and applies a custom Hex accent color
 */
export function saveAccentColor(hexColor) {
  const settings = getSettings();
  settings.accentColor = hexColor;
  saveSettings(settings);
  applyAccentColor(hexColor);
}

/**
 * Computes CSS properties from a hex color
 */
function applyAccentColor(hex) {
  const root = document.documentElement;
  
  const hsl = hexToHSL(hex);
  const rgb = hexToRGB(hex);
  
  root.style.setProperty('--accent-h', String(hsl.h));
  root.style.setProperty('--accent-s', `${hsl.s}%`);
  root.style.setProperty('--accent-l', `${hsl.l}%`);
  root.style.setProperty('--accent-color-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
}

/**
 * Converts Hex string to HSL
 */
export function hexToHSL(hex) {
  // Strip # if present
  hex = hex.replace(/^#/, '');
  
  let r = parseInt(hex.substring(0, 2), 16) / 255;
  let g = parseInt(hex.substring(2, 4), 16) / 255;
  let b = parseInt(hex.substring(4, 6), 16) / 255;

  let max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;

  if (max === min) {
    h = s = 0; // achromatic
  } else {
    let d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100)
  };
}

/**
 * Converts Hex string to RGB
 */
export function hexToRGB(hex) {
  hex = hex.replace(/^#/, '');
  const bigint = parseInt(hex, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return { r, g, b };
}
