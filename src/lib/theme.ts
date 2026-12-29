export type ThemePreference = "system" | "light" | "dark";

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

/** "system" removes data-theme so tokens.css follows prefers-color-scheme. */
export function applyTheme(preference: ThemePreference): void {
  const root = document.documentElement;
  if (preference === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", preference);
}

export function nextTheme(preference: ThemePreference): ThemePreference {
  if (preference === "system") return "light";
  if (preference === "light") return "dark";
  return "system";
}

/** Every colour token the UI paints with (tokens.css). The user may recolour each one
 * from Settings › Display; values live on this PC (localStorage, shared by the main
 * and POS windows) and are applied as inline custom properties over the stylesheet. */
export const COLOR_TOKENS = [
  "bg",
  "surface",
  "surface-2",
  "line",
  "ink",
  "ink-2",
  "brand",
  "brand-ink",
  "brand-soft",
  "ok",
  "ok-soft",
  "warn",
  "warn-soft",
  "danger",
  "danger-soft",
  "info",
  "info-soft",
  "focus",
  "chart-1",
] as const;
export type ColorToken = (typeof COLOR_TOKENS)[number];
export type ColorPalette = Partial<Record<ColorToken, string>>;

const COLORS_KEY = "mizanpos.ui.colors";
const TILES_KEY = "mizanpos.pos.productTiles";
const HEX = /^#[0-9a-fA-F]{6}$/;

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readColors(): ColorPalette {
  try {
    const raw = storage()?.getItem(COLORS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const palette: ColorPalette = {};
    for (const token of COLOR_TOKENS) {
      const value = parsed[token];
      if (typeof value === "string" && HEX.test(value)) palette[token] = value;
    }
    return palette;
  } catch {
    return {};
  }
}

export function applyColors(palette: ColorPalette): void {
  const root = document.documentElement;
  for (const token of COLOR_TOKENS) {
    const value = palette[token];
    if (value && HEX.test(value)) root.style.setProperty(`--${token}`, value);
    else root.style.removeProperty(`--${token}`);
  }
}

export function saveColors(palette: ColorPalette): void {
  try {
    storage()?.setItem(COLORS_KEY, JSON.stringify(palette));
  } catch {
    // a blocked storage only forgets the choice at the next start
  }
  applyColors(palette);
  window.dispatchEvent(new Event("mizanpos:colors"));
}

/** The stylesheet's current value of a token, for the colour inputs' starting point. */
export function currentColor(token: ColorToken): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--${token}`).trim();
  return HEX.test(value) ? value : "#000000";
}

type FullPalette = Record<ColorToken, string>;
const preset = (id: string, palette: FullPalette) => ({ id, palette });

/** Suggested designs: a full palette each, applied in one tap then fine-tuned per token. */
export const COLOR_PRESETS: readonly { id: string; palette: FullPalette }[] = [
  preset("mizan", {
    bg: "#f4f7f2",
    surface: "#ffffff",
    "surface-2": "#e8efe4",
    line: "#cfdcc9",
    ink: "#17251a",
    "ink-2": "#526155",
    brand: "#1d7a43",
    "brand-ink": "#ffffff",
    "brand-soft": "#dff2e3",
    ok: "#1b7f3b",
    "ok-soft": "#ddf3e3",
    warn: "#9a5b00",
    "warn-soft": "#ffe7b8",
    danger: "#b42318",
    "danger-soft": "#fbe3e0",
    info: "#1d4ed8",
    "info-soft": "#dce6fb",
    focus: "#1d7a43",
    "chart-1": "#1d7a43",
  }),
  preset("gold", {
    bg: "#fbfaf7",
    surface: "#ffffff",
    "surface-2": "#f3f1eb",
    line: "#e4e0d6",
    ink: "#1c1917",
    "ink-2": "#5c5852",
    brand: "#ffc300",
    "brand-ink": "#1c1917",
    "brand-soft": "#fff3c4",
    ok: "#1b7f3b",
    "ok-soft": "#ddf3e3",
    warn: "#9a5b00",
    "warn-soft": "#ffe7b8",
    danger: "#b42318",
    "danger-soft": "#fbe3e0",
    info: "#1d4ed8",
    "info-soft": "#dce6fb",
    focus: "#1d4ed8",
    "chart-1": "#2a78d6",
  }),
  preset("ocean", {
    bg: "#eef6fb",
    surface: "#ffffff",
    "surface-2": "#dcecf7",
    line: "#b9d4e8",
    ink: "#0f2436",
    "ink-2": "#456173",
    brand: "#0277bd",
    "brand-ink": "#ffffff",
    "brand-soft": "#d3ecfa",
    ok: "#137547",
    "ok-soft": "#d9f2e2",
    warn: "#9a5b00",
    "warn-soft": "#ffe7b8",
    danger: "#b42318",
    "danger-soft": "#fbe3e0",
    info: "#01579b",
    "info-soft": "#d3ecfa",
    focus: "#0277bd",
    "chart-1": "#0288d1",
  }),
  preset("desert", {
    bg: "#faf3e7",
    surface: "#fffaf0",
    "surface-2": "#f1e3cb",
    line: "#dfc9a3",
    ink: "#33241a",
    "ink-2": "#715c4a",
    brand: "#c05621",
    "brand-ink": "#ffffff",
    "brand-soft": "#fbe3d3",
    ok: "#2f7d32",
    "ok-soft": "#e0f0da",
    warn: "#975a16",
    "warn-soft": "#fdeec9",
    danger: "#b42318",
    "danger-soft": "#fbe3e0",
    info: "#2b6cb0",
    "info-soft": "#dbeafe",
    focus: "#c05621",
    "chart-1": "#dd6b20",
  }),
  preset("violet", {
    bg: "#f5f1fb",
    surface: "#ffffff",
    "surface-2": "#e9e2f7",
    line: "#cfc0ec",
    ink: "#241737",
    "ink-2": "#5d4f78",
    brand: "#6d28d9",
    "brand-ink": "#ffffff",
    "brand-soft": "#ede9fe",
    ok: "#15803d",
    "ok-soft": "#dcfce7",
    warn: "#b45309",
    "warn-soft": "#fef3c7",
    danger: "#be123c",
    "danger-soft": "#ffe4e6",
    info: "#4338ca",
    "info-soft": "#e0e7ff",
    focus: "#6d28d9",
    "chart-1": "#7c3aed",
  }),
  preset("rose", {
    bg: "#fdf2f5",
    surface: "#ffffff",
    "surface-2": "#fbe3ea",
    line: "#f3c2d0",
    ink: "#38141f",
    "ink-2": "#75505c",
    brand: "#be185d",
    "brand-ink": "#ffffff",
    "brand-soft": "#fce7f3",
    ok: "#15803d",
    "ok-soft": "#dcfce7",
    warn: "#b45309",
    "warn-soft": "#fef3c7",
    danger: "#b91c1c",
    "danger-soft": "#fee2e2",
    info: "#1d4ed8",
    "info-soft": "#dbeafe",
    focus: "#be185d",
    "chart-1": "#db2777",
  }),
  preset("night", {
    bg: "#101418",
    surface: "#171d24",
    "surface-2": "#212a34",
    line: "#33404e",
    ink: "#eef4f8",
    "ink-2": "#a9bac7",
    brand: "#f5b301",
    "brand-ink": "#1c1917",
    "brand-soft": "#3d3110",
    ok: "#4cc26f",
    "ok-soft": "#12331c",
    warn: "#f0b34a",
    "warn-soft": "#3a2a0a",
    danger: "#f0716a",
    "danger-soft": "#3b1512",
    info: "#7fa6ff",
    "info-soft": "#14213f",
    focus: "#7fa6ff",
    "chart-1": "#3987e5",
  }),
  preset("forestNight", {
    bg: "#0d1712",
    surface: "#14231b",
    "surface-2": "#1d3226",
    line: "#2e4a39",
    ink: "#e8f5ec",
    "ink-2": "#a7c4b2",
    brand: "#d4a017",
    "brand-ink": "#17251a",
    "brand-soft": "#33400f",
    ok: "#5fd68a",
    "ok-soft": "#12331c",
    warn: "#f0b34a",
    "warn-soft": "#3a2a0a",
    danger: "#f0716a",
    "danger-soft": "#3b1512",
    info: "#7fd4c1",
    "info-soft": "#12332c",
    focus: "#d4a017",
    "chart-1": "#34c759",
  }),
  preset("mono", {
    bg: "#f4f4f5",
    surface: "#ffffff",
    "surface-2": "#e4e4e7",
    line: "#d4d4d8",
    ink: "#18181b",
    "ink-2": "#52525b",
    brand: "#18181b",
    "brand-ink": "#ffffff",
    "brand-soft": "#e4e4e7",
    ok: "#166534",
    "ok-soft": "#dcfce7",
    warn: "#92400e",
    "warn-soft": "#fef3c7",
    danger: "#991b1b",
    "danger-soft": "#fee2e2",
    info: "#1e40af",
    "info-soft": "#dbeafe",
    focus: "#18181b",
    "chart-1": "#3f3f46",
  }),
];

/** Whether the till shows the product squares (off by default: added items as strips). */
export function readProductTiles(): boolean {
  try {
    return storage()?.getItem(TILES_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveProductTiles(on: boolean): void {
  try {
    storage()?.setItem(TILES_KEY, on ? "1" : "0");
  } catch {
    // a blocked storage only forgets the choice at the next start
  }
  window.dispatchEvent(new Event("mizanpos:tiles"));
}
