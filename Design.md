# Design Guide

## 1. Design Philosophy
- **Bright & Playful:** Cheerful colors that keep 6–12 year olds excited to learn.
- **Big & Readable:** Extra-large text and wide buttons for effortless reading and tapping.
- **Mobile-First:** Smooth layout across phones, tablets, and classroom screens.

## 2. Color Palette
- **Hero Surface:** Blue-to-Indigo gradient (`from-blue-500 to-indigo-600`) with white text.
- **Header & Footer:** Soft green (`bg-green-100`) with clean borders.
- **Primary Action (CTA):** Bright yellow (`bg-yellow-400`, hover `bg-yellow-300`) with bold black text.
- **Quiz Option Buttons:** Friendly blue (`bg-blue-500`, hover `bg-blue-600`) with white text.
- **Feedback Colors:**
  - Correct / Success / Restart: Green (`text-green-600`, `bg-green-500`)
  - Wrong Answer / Error Alert: Red (`text-red-600`, `border-red-300`)

## 3. Full-Stack UI Components
- **Category Selector (`/quiz` start):** Grid of colorful rounded cards with topic emoji/icon + category name (e.g., 🚀 Science, 🐾 Animals, 🌍 Geography, 🔢 Math, 🇵🇰 Pakistan GK, 🎲 All Topics).
- **API Loading State:** Centered white card with a playful pulse/spinner and `"Loading your quiz..."`.
- **API Error State:** Friendly message (`"Oops! Couldn't load questions right now."`) with a large yellow **Try Again** button.

## 4. Typography & Responsive Patterns
- **Headings:** `text-3xl` / `text-4xl` on mobile scaling to `xl:text-6xl` / `xl:text-8xl`.
- **Body & Options:** `text-xl` / `text-2xl` scaling to `xl:text-4xl`.
- **Navigation:** Mobile slide-out drawer below `md`; horizontal top links on `md+`.
- **Wrong Answers Review:** Stacked cards below `xl`; 4-column comparison table on `xl+`.
