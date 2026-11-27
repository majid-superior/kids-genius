# Design Guide

## 1. Design Philosophy
- **Bright & Playful:** Cheerful colors that keep kids engaged without visual clutter.
- **Big & Readable:** Extra-large text and wide buttons designed for young readers.
- **Mobile-First:** Works smoothly on phones, tablets, and classroom desktops.

## 2. Color Palette
- **Hero Surface:** Blue-to-Indigo gradient (`from-blue-500 to-indigo-600`) with white text.
- **Header & Footer:** Soft green (`bg-green-100`) with crisp borders.
- **Primary Action (CTA):** Bright yellow (`bg-yellow-400`, hover `bg-yellow-300`) with black bold text.
- **Quiz Option Buttons:** Friendly blue (`bg-blue-500`, hover `bg-blue-600`) with white text.
- **Feedback Colors:**
  - Correct / Success / Restart: Green (`text-green-600`, `bg-green-500`)
  - Wrong Answer: Red (`text-red-600`, `border-red-300`)

## 3. Typography & Spacing
- **Headings:** Bold, `text-3xl` / `text-4xl` on mobile scaling up to `xl:text-6xl` / `xl:text-8xl`.
- **Body & Options:** `text-xl` / `text-2xl` scaling up to `xl:text-4xl`.
- **Cards & Buttons:** Rounded corners (`rounded-lg`, `rounded-2xl`) with soft shadows (`shadow-md`, `shadow-lg`).

## 4. Responsive Patterns
- **Navigation:** Hamburger slide-out drawer below `md`; horizontal links on `md+`.
- **Wrong Answers Review:** Stacked bordered cards below `xl`; full 4-column table on `xl+`.
