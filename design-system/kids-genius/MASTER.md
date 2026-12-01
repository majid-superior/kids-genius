# Kids Genius — UI/UX Pro Max Design System (MASTER)

> Generated using the **UI/UX Pro Max** design intelligence datasets (`ui-reasoning.csv` #9 Educational App & #152 Kids Learning, `colors.csv` #9 & #152, `styles.csv` Claymorphism + Vibrant & Block-based + Accessible & Ethical, `typography.csv` #71 Nunito + DM Sans).

---

## 1. Visual Direction & Style Philosophy
- **Primary Style:** **Claymorphism + Tactile Micro-Interactions**
  - Chunky, friendly rounded geometry (`rounded-2xl` / `rounded-3xl`, 16–24px radii)
  - Soft layered clay shadows + crisp 2px pastel borders
  - Tactile 3D push buttons with subtle bottom lip & 150–200ms smooth press feedback (no layout shift)
- **Secondary Style:** **Accessible & Ethical + Flat Solid Colors**
  - Strictly **solid colors** everywhere (never use CSS/Tailwind gradients on hero banners, cards, buttons, bars, or text)
  - Clean, direct headings — **no decorative eyebrow/pill badges** above headings
  - Minimum 4.5:1 contrast for body text (7:1+ target for primary ink)
  - Visible 3px keyboard focus rings (`:focus-visible`)
  - Minimum 48×48px tap targets for children aged 6–12
  - Full `prefers-reduced-motion: reduce` support
  - Vector SVG icons (`@heroicons/react`) for all UI chrome (no structural emojis on nav/buttons/alerts)

---

## 2. Color Palette (Semantic Tokens)

| Token | Hex | Role |
|---|---|---|
| `--kg-canvas` | `#F4F7FF` | Global soft sky-tinted page background |
| `--kg-surface` | `#FFFFFF` | Primary card & modal surface |
| `--kg-surface-muted` | `#EEF2FF` | Tinted containers, badges, input idle fill |
| `--kg-ink` | `#0F172A` | Primary heading & body ink (high contrast) |
| `--kg-ink-muted` | `#475569` | Secondary descriptions & labels (≥ 6.5:1 on white) |
| `--kg-border` | `#DCE6FF` | Default clay card border |
| `--kg-primary` | `#4F46E5` | Primary brand Indigo (navigation active, focus, links) |
| `--kg-primary-bright` | `#2563EB` | Interactive Learning Blue |
| `--kg-cta` | `#FACC15` | Primary sunny yellow CTA background |
| `--kg-cta-edge` | `#CA8A04` | Tactile 3D bottom lip for yellow CTA |
| `--kg-cta-ink` | `#0F172A` | High-contrast dark ink on yellow CTA (> 12:1) |
| `--kg-success` | `#10B981` | Correct answers, streaks, active status |
| `--kg-danger` | `#DC2626` | Errors, missed answers, destructive toggles |
| `--kg-accent-pink` | `#EC4899` | Playful highlights & category variety |
| `--kg-accent-orange` | `#F97316` | Streaks, badges & energy accents |

---

## 3. Typography (`Nunito` + `DM Sans`)
- **Headings / Display (`font-display`):** `Nunito` (700, 800, 900) — rounded terminals, friendly & unmistakable for kids.
- **Body / UI (`font-sans`):** `DM Sans` (400, 500, 600, 700) — clean geometric legibility for questions, explanations, and dashboards.
- **Scale:**
  - Hero Headline: `clamp(2.25rem, 4.5vw, 4rem)` (`leading-[1.08]`, `tracking-tight`)
  - Section Heading: `text-2xl sm:text-3xl lg:text-4xl font-extrabold`
  - Card Title: `text-xl sm:text-2xl font-extrabold`
  - Quiz Question: `text-xl sm:text-2xl lg:text-3xl font-bold leading-snug`
  - Quiz Option: `text-lg sm:text-xl font-bold`
  - Body Copy: `text-base sm:text-lg leading-relaxed`

---

## 4. Spacing, Elevation & Motion Rules
- **Layout:** `min-h-screen flex flex-col` with sticky glassmorphic header (`sticky top-0 z-30`) and non-overlapping footer (`mt-auto`).
- **Container Max Widths:** `max-w-7xl` for marketing/admin pages, `max-w-6xl` for dashboard, `max-w-3xl` for focused quiz play.
- **Clay Card Elevation:** `shadow-[0_10px_28px_-8px_rgba(37,99,235,0.12),0_2px_6px_rgba(15,23,42,0.04)]`
- **Tactile Buttons:** Bottom depth border (`border-b-4` or `box-shadow: 0 4px 0 ...`) that compresses smoothly on `:active` (`translate-y-0.5`).
- **Reduced Motion:** Disable transitions/animations cleanly under `@media (prefers-reduced-motion: reduce)`.
