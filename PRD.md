# Product Requirements Document (PRD)

## 1. Overview
**Kids Genius** is a simple, colorful, and interactive general-knowledge quiz web app built for children aged **6–12**. Kids learn while playing through randomized multiple-choice quizzes and clear explanations.

## 2. Target Audience
- **Primary:** Children aged 6–12 years.
- **Secondary:** Parents and classroom teachers looking for safe, ad-free learning activities.

## 3. Goals
- Make general-knowledge learning fun and stress-free.
- Provide clear explanations for wrong answers so kids learn from mistakes.
- Keep navigation effortless with large buttons and readable text on both mobile and desktop.

## 4. Core Features
- **Home Page (`/`):** Welcoming hero section, "Start Quiz" call-to-action, and key value highlights.
- **Interactive Quiz (`/quiz`):**
  - Randomly selects **10 questions** per round from a 100-question bank.
  - Multiple-choice answers (4 options per question).
  - Final score summary + detailed review of wrong answers with explanations.
  - One-click **Restart Quiz** with a fresh set of random questions.
- **About Page (`/about`):** Short overview of the platform's mission.
- **Contact Page (`/contact`):** Quick feedback form that sends messages directly via WhatsApp.
- **404 Page (`*`):** Kid-friendly "Page Not Found" screen with a button back home.

## 5. Out of Scope (Current Version)
- User accounts / login (safe, zero-data-collection experience for kids).
- Backend database or paid subscriptions.
