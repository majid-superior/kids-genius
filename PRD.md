# Product Requirements Document (PRD)

## 1. Overview
**Kids Genius** is a colorful, full-stack general-knowledge quiz web application for children aged **6–12**, built on the **All-in-One Netlify Stack** (Vite + React, Netlify Functions, and Netlify Database PostgreSQL).

## 2. Target Audience
- **Students (Ages 6–12):** Play randomized quizzes, review explanations, and track personal scores.
- **Guests:** Can jump straight into quizzes without signing up.
- **Admins / Teachers:** Manage the question bank, view platform statistics, and manage user roles.

## 3. Core Features
- **Interactive Quiz (`/quiz`):**
  - Serves **10 random active questions** from PostgreSQL (optionally filtered by category).
  - Instant score calculation and wrong-answer explanations.
  - Automatically saves completed quiz attempts for logged-in users.
- **User Authentication (`/login`, `/register`):**
  - Simple email + password signup and login.
  - First registered user becomes the initial `admin`; subsequent signups default to `student`.
- **Student Dashboard (`/dashboard`):**
  - Displays personal best score, total quizzes played, average score, and recent quiz history.
- **Admin Dashboard (`/admin`):**
  - **Stats Overview:** Total users, active questions, total quizzes played, and average score.
  - **Question Manager:** Add, edit, activate/deactivate, and delete quiz questions & categories.
  - **User Manager:** View registered users and toggle `student` / `admin` roles.
- **Static & Support Pages:** Home (`/`), About (`/about`), WhatsApp Contact (`/contact`), and 404 (`*`).
