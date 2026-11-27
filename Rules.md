# Project Rules

## 1. Kid-First Content & Safety
- Keep all questions, options, and explanations **age-appropriate (6–12 years)**, positive, and easy to read.
- Never collect personal data from children or add third-party tracking scripts.

## 2. Code Style & Architecture
- Use **functional React components** and React Hooks (`useState`, `useEffect`).
- Keep components small, focused, and easy to understand.
- Prefer **Tailwind CSS utility classes** for styling instead of custom CSS files.
- Use `Link` from `react-router-dom` for internal navigation (never raw `<a>` tags for internal routes).

## 3. UI & Accessibility Standards
- Buttons and tap targets must be large and easy to tap on phones and tablets.
- Maintain high text contrast and large font sizes (`text-xl` to `text-4xl`).
- Always test layouts on both **mobile** and **desktop (`xl`)** screens.

## 4. Question Bank (`src/assets/data.js`) Rules
- Every question object **must** include `question`, `option1`, `option2`, `option3`, `option4`, `ans`, and `definition`.
- `ans` must be a **number from `1` to `4`** matching the correct `option1`–`option4`.
- Double-check facts and spelling before adding new questions.

## 5. Workflow Rules
- Run `npm run lint` and `npm run build` before pushing changes.
- Keep commits small and descriptive.
