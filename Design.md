# Design Guide

## 1. Visual Identity
- **Playful & Clear for Kids:** Public and student views (`Home`, `Quiz`, `Dashboard`) keep large typography, bright yellow CTAs, and friendly blue/green accents.
- **Clean & Structured for Admins:** The Admin Dashboard (`/admin`) uses clean white cards, status badges, category pills, search/filter bars, and native modal dialogs (`<dialog>`) for editing and confirming deletions.

## 2. Color System
- **Brand Hero:** `bg-gradient-to-r from-blue-500 to-indigo-600` (`text-white`)
- **Header & Footer:** `bg-green-100`
- **Primary CTA:** `bg-yellow-400 hover:bg-yellow-300 text-black`
- **Quiz Buttons / Primary Links:** `bg-blue-500 hover:bg-blue-600 text-white`
- **Semantic Badges:**
  - Active / Correct / Admin Success: `bg-green-100 text-green-800` / `bg-green-500`
  - Wrong / Delete / Inactive: `bg-red-100 text-red-700` / `bg-red-500`

## 3. Forms, Modals & Tables
- **Auth Forms (`/login`, `/register`):** Centered white cards with explicit `<label>` elements, proper `autocomplete` attributes (`email`, `current-password`, `new-password`), and clear inline error banners.
- **Admin Modals:** Native `<dialog>` elements opened via `.showModal()` for keyboard accessibility (`Esc` to close) and focus trapping.
- **Responsive Data Display:** Horizontally scrollable tables (`overflow-x-auto`) on desktop paired with stacked summary cards on mobile where needed.
