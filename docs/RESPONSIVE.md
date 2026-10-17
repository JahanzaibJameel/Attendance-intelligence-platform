# Responsive Design

The app is **mobile-first** and verified to have **no horizontal overflow** from **320px** up to wide desktops (≥1440px).

## Breakpoints

Default Tailwind v4 breakpoints are used:

| Prefix | Min width | Typical device |
| --- | --- | --- |
| `sm:` | 640px | Large phone / small tablet |
| `md:` | 768px | Tablet |
| `lg:` | 1024px | Small laptop |
| `xl:` | 1280px | Desktop |

## App shell

The shell lives in `src/layout/AppLayout.tsx` + `src/components/layout/*`:

- **Header (`TopNavigation`)** — fixed, height `h-16`. On small screens the search condenses to an icon, the user menu shows an avatar, and a **menu button** appears to open the sidebar.
- **Sidebar (`MinimalSidebar`)** — fixed below the header (`top-16`):
  - `< lg`: an **off-canvas drawer** hidden by default (`-translate-x-full`), revealed with a backdrop when opened; auto-closes on navigation.
  - `lg → xl`: **collapsed** to icons (`w-16`) to match the content offset.
  - `≥ xl`: **expanded** (`w-64`), with hover-to-expand on the collapsed range.
- **Content (`main`)** — offset for the fixed header (`pt-16`) and, on desktop, the sidebar (`lg:pl-16 xl:pl-64`). Pages own their own inner padding.

`AppLayout` owns the drawer state (`isMobileOpen`) and opens it from the header menu button.

## Patterns used across pages

- **Padding ramps:** `p-4 sm:p-6 lg:p-8` at the page root.
- **Grids:** stack to one column by default and expand: `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`.
- **Headers:** `flex-col md:flex-row` with wrapping meta rows; full-width buttons collapse to icon+label.
- **Tables:** wrapped in `overflow-x-auto`; non-essential columns are hidden at breakpoints (`hidden md:table-cell`); on small screens some tables switch to stacked/definition layouts.
- **Charts:** fixed heights that shrink on mobile (`h-48 sm:h-64`).
- **Skeletons/loading:** `DashboardSkeleton` stacks its header and uses flexible-width placeholders so it never overflows.

## Verifying a change

1. At ~375px and ~1440px, ensure there is **no horizontal page scroll** (`document.scrollWidth <= window.innerWidth`).
2. Toggle the mobile drawer; confirm it opens, links navigate, and it closes after navigation or backdrop tap.
3. Check the sidebar aligns with the content offset at `lg` and `xl`.
4. Re-check both light and dark themes.
