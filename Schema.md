# Database Schema (PostgreSQL — Netlify Database)

Managed via SQL migrations in `netlify/database/migrations/`.

## 1. `users`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Unique user ID |
| `name` | `TEXT` | `NOT NULL` | Display name |
| `email` | `TEXT` | `NOT NULL UNIQUE` | Lowercase login email |
| `password_hash` | `TEXT` | `NOT NULL` | `salt:scryptHash` string |
| `role` | `TEXT` | `NOT NULL DEFAULT 'student'` | `'student'` or `'admin'` |
| `created_at` | `TIMESTAMPTZ` | ` NOT NULL DEFAULT NOW()` | Registration timestamp |

## 2. `questions`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Question ID |
| `question` | `TEXT` | `NOT NULL` | Question prompt |
| `option1` | `TEXT` | `NOT NULL` | Choice 1 (`ans = 1`) |
| `option2` | `TEXT` | `NOT NULL` | Choice 2 (`ans = 2`) |
| `option3` | `TEXT` | `NOT NULL` | Choice 3 (`ans = 3`) |
| `option4` | `TEXT` | `NOT NULL` | Choice 4 (`ans = 4`) |
| `ans` | `SMALLINT` | `NOT NULL CHECK (ans BETWEEN 1 AND 4)` | 1-based correct option |
| `definition` | `TEXT` | `NOT NULL` | Kid-friendly explanation |
| `category` | `TEXT` | `NOT NULL DEFAULT 'General'` | Topic category |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Whether served in quizzes |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Created timestamp |

## 3. `quiz_attempts`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Attempt ID |
| `user_id` | `INTEGER` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | Student who played |
| `category` | `TEXT` | `NOT NULL DEFAULT 'All'` | Selected quiz category |
| `score` | `SMALLINT` | `NOT NULL` | Correct answers count |
| `total_questions` | `SMALLINT` | `NOT NULL` | Total questions in round |
| `wrong_answers` | `JSONB` | `NOT NULL DEFAULT '[]'` | Array of missed Q&A details |
| `completed_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Completion timestamp |
