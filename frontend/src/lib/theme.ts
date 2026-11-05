// Light or dark (replica/brand.md). "system" follows the computer's setting; "light" and "dark" put
// data-theme on <html>, which tokens.css answers. The choice is remembered in this browser only.
// index.html applies a saved choice before the page draws, so a dark choice never flashes light.
import { useEffect, useState } from "react";

export type ThemeChoice = "system" | "light" | "dark";
export type Theme = "light" | "dark";

export const THEME_KEY = "pitch.theme"; // also read by the script in index.html
const CHANGED = "pitch:theme";
const systemLight = () => window.matchMedia("(prefers-color-scheme: light)");

export function themeChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system"; // storage blocked (private windows): just follow the computer
  }
}

/** The theme on screen now. */
export function currentTheme(): Theme {
  const set = document.documentElement.dataset.theme;
  if (set === "light" || set === "dark") return set;
  return systemLight().matches ? "light" : "dark";
}

export function setThemeChoice(choice: ThemeChoice) {
  const root = document.documentElement;
  if (choice === "system") delete root.dataset.theme;
  else root.dataset.theme = choice;
  try {
    if (choice === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, choice);
  } catch {
    // not remembered, but applied
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** The theme on screen, updated when it changes (a choice in Settings, or the computer's setting). */
export function useTheme(): Theme {
  const [theme, setTheme] = useState(currentTheme);
  useEffect(() => {
    const update = () => setTheme(currentTheme());
    const media = systemLight();
    window.addEventListener(CHANGED, update);
    media.addEventListener("change", update);
    return () => {
      window.removeEventListener(CHANGED, update);
      media.removeEventListener("change", update);
    };
  }, []);
  return theme;
}
