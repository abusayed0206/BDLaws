/** Appearance choices, kept in localStorage and applied before the first screen. */
export const READING_SIZES = { small: "16px", normal: "18px", large: "21px" } as const;
export type ReadingSize = keyof typeof READING_SIZES;
export type Theme = "light" | "dark";

export function savedTheme(): Theme {
  const saved = localStorage.getItem("themePreference");
  if (saved === "light" || saved === "dark") return saved;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function savedReadingSize(): ReadingSize {
  const saved = localStorage.getItem("readingSize");
  return saved && saved in READING_SIZES ? (saved as ReadingSize) : "normal";
}

export function savedFont() {
  return localStorage.getItem("fontPreference") || "Kalpurush";
}

export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export function applyReadingSize(size: ReadingSize) {
  document.documentElement.style.setProperty("--reading-size", READING_SIZES[size]);
}

export function applyFont(font: string) {
  document.documentElement.style.setProperty("--font-main", `"${font}"`);
}
