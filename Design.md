# Design Guide (UI/UX Pro Max)

> Full design tokens and rules live in [design-system/kids-genius/MASTER.md](design-system/kids-genius/MASTER.md).

## 1. Design Philosophy
- **Claymorphic & Playful:** Soft 3D clay cards, chunky rounded radii (`rounded-2xl` / `rounded-3xl`), and tactile push-down buttons tailored for ages 6–12.
- **High-Contrast & Accessible:** WCAG AA/AAA text contrast (`#0F172A` / `#475569`), ≥48px touch targets, visible 3px focus rings, keyboard shortcuts (`1–4` + `Enter` in Quiz), and full `prefers-reduced-motion` support.
- **Vector Icon Discipline:** Structural navigation, controls, and alerts use `@heroicons/react` SVGs; topic emojis remain strictly data-driven category badges.

## 2. Color Palette & Typography
- **Fonts:** `Nunito` (700/800/900) for playful rounded headings + `DM Sans` (400–700) for ultra-legible body copy and tables.
- **Canvas & Surfaces:** Soft sky-tinted background (`#F4F7FF`) with pure white clay cards (`#FFFFFF`, `2px solid #DCE6FF`).
- **Hero Surface:** Solid Indigo (`bg-indigo-600`) with white text (strictly solid colors — no gradients anywhere on the site).
- **Clean Headings:** No decorative pill badges or eyebrow kicker tags above headings.
- **Header & Footer:** Frosted sticky white header (`bg-white/92 backdrop-blur-md`) + clean non-overlapping flex footer.
- **Primary Action (CTA):** Sunny yellow tactile 3D button (`.kg-btn-cta`, `#FACC15` with `#CA8A04` bottom lip and `#0F172A` text).
- **Feedback Colors:** Emerald (`#10B981` / `#059669`) for correct/success, Amber (`#F59E0B`) for hints & explanations, Rose (`#DC2626`) for errors & missed answers.

## 3. Core UI Components
- **Interactive Home Hero:** Split hero with a live mini sample quiz card, topic discovery strip, 4-card feature grid, and 3-step guide.
- **Quiz Flow (`/quiz`):** Color-coded pastel topic cards, featured "All Topics" adventure banner, segmented progress bar, A/B/C/D option tiles with instant explanation feedback, and a solid-color SVG score ring + 3-star celebration card.
- **Learner Dashboard & Admin Portal:** Unified claymorphic cards, podium-styled leaderboard badges, accessible tablists, and responsive tables.
