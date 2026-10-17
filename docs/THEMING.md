# Theming (Light / Dark / System)

This project uses **class-based dark mode** with Tailwind CSS v4. There are three modes — `light`, `dark`, and `system` — and the toggle persists the user’s choice.

## How it works

1. **Toggle** — `ThemeToggle` (in `TopNavigation`) calls `useTheme().setTheme()` and cycles `light → dark → system`.
2. **Provider** — `ThemeProvider` (`src/context/ThemeContext.tsx`) holds the selected mode and computes the **effective** theme:
   - `light`/`dark` → used directly.
   - `system` → resolved from `window.matchMedia('(prefers-color-scheme: dark)')`, and it re-evaluates when the OS preference changes.
3. **Applying the mode** — the provider adds `dark` or `light` to `<html>` and updates the `<meta name="theme-color">`.
4. **Wiring utilities** — `src/styles/index.css` declares:

   ```css
   @custom-variant dark (&:where(.dark, .dark *));
   ```

   This tells Tailwind v4 that every `dark:` utility applies when the `.dark` class is present (instead of following the OS media query, which is the v4 default).

5. **Initial paint** — `src/main.tsx` runs `initializeTheme()` before React renders. It reads `localStorage.theme` (resolving `system` against the OS) and sets the correct class up front so there’s no wrong-theme flash.

## Tokens & palette

- **Color palette (Tailwind):** declared in the `@theme` block in `src/styles/index.css` — `primary` (blue), `secondary` (cyan), `accent` (pink), plus full `success` / `warning` / `danger` / `info` scales, a neutral `surface` scale (`surface-0` = white → `surface-950` = near-black), and a `dark` neutral scale.
- **Semantic CSS variables:** `src/styles/design-tokens.css` defines `--bg-*`, `--text-*`, `--surface-*`, `--border-*` (space-separated RGB) for both `:root` and `.dark`, plus global color transitions and print overrides.
- **Component styles:** implemented inline with Tailwind utilities (with paired `dark:` classes) inside each component; the old `src/styles/ComponentStyles.module.css` was removed in the 2026-10-11 cleanup.

## Usage guidelines

- Prefer semantic, paired utilities so both themes are handled explicitly:

  ```tsx
  <div className="bg-white text-gray-900 dark:bg-surface-950 dark:text-slate-100">
    <p className="text-gray-600 dark:text-slate-400">…</p>
  </div>
  ```

- For app surfaces, the convention is `bg-surface-0 dark:bg-surface-950` (page/cards) and `bg-surface-50 dark:bg-surface-900` (subtle panels), matching the app shell.
- Status colors have dark variants baked into their scales (e.g. `bg-success-100 dark:bg-success-900/20 text-success-800 dark:text-success-400`).
- Native controls follow the theme via `color-scheme` (`:root { color-scheme: light }`, `.dark { color-scheme: dark }`).

## Adding a new themeable surface

1. Add the color(s) to the `@theme` palette in `src/styles/index.css` if they don’t exist.
2. Use paired `light`/`dark` utilities in the component.
3. Verify both themes (and the `system` mode) visually.

## Troubleshooting

- **Dark mode not applying to a class?** Make sure you’re using `dark:` utilities (which respond to the `.dark` class). Avoid hand-rolled media queries like `@media (prefers-color-scheme: dark)` — they bypass the toggle.
- **Theme flashes on load?** Keep `initializeTheme()` in `main.tsx` resolving `system` correctly, and don’t defer reading `localStorage`.
