# Product Requirements Document (PRD)

## 1. Overview
**Kids Genius** is a full-stack, interactive quiz web application for children aged **6–12**. It delivers colorful, multiple-choice quizzes across fun topics, backed by a central database of questions and categories.

## 2. Target Audience
- **Primary:** Children aged 6–12 years.
- **Secondary:** Parents and teachers looking for safe, engaging classroom or home learning.

## 3. Goals
- Make general-knowledge learning fun and effortless.
- Organize quizzes by **categories** (Science, Animals, Geography, Math, Pakistan GK, or Mixed).
- Serve dynamic, randomized questions from a central database so content can grow without rebuilding the frontend.
- Teach through instant score summaries and kid-friendly explanations for missed questions.

## 4. Core Features
### Frontend
- **Home (`/`):** Welcoming hero banner, "Start Quiz" CTA, and feature highlights.
- **Category Picker & Quiz (`/quiz`):**
  - Choose "All Topics" or a specific category.
  - Answer **10 randomized multiple-choice questions** fetched from the backend API.
  - View final score, review wrong answers with explanations, and restart anytime.
- **About (`/about`) & Contact (`/contact`):** Mission overview and direct WhatsApp feedback sender.
- **Friendly UI States:** Clear loading and retry screens when fetching data from the server, plus a custom 404 page.

### Backend & Database
- **Question & Category Store:** PostgreSQL database storing structured categories and quiz questions.
- **Quiz REST API:** Express endpoints serving categories and randomized question sets filtered by topic.
- **Data Seeding:** Automated seed script migrating the initial 100+ questions into PostgreSQL.

## 5. Out of Scope (Current Version)
- Child user accounts, passwords, or personal data collection.
- Paid subscriptions or advertisements.
