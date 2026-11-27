# Data Schema

Kids Genius currently runs client-side using static data in `src/assets/data.js` and React component state.

## 1. Question Schema (`src/assets/data.js`)
```json
{
  "question": "What is the national animal of Pakistan?",
  "option1": "Lion",
  "option2": "Markhor",
  "option3": "Tiger",
  "option4": "Elephant",
  "ans": 2,
  "definition": "The Markhor is Pakistan’s national animal, known for its spiral horns..."
}
```

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `question` | `string` | Yes | The quiz question text shown to the child. |
| `option1` | `string` | Yes | First answer choice (`ans: 1`). |
| `option2` | `string` | Yes | Second answer choice (`ans: 2`). |
| `option3` | `string` | Yes | Third answer choice (`ans: 3`). |
| `option4` | `string` | Yes | Fourth answer choice (`ans: 4`). |
| `ans` | `number` | Yes | 1-based index (`1`–`4`) of the correct option. |
| `definition` | `string` | Yes | Kid-friendly explanation shown when answered wrong. |

## 2. Quiz Runtime State (`src/pages/Quiz.jsx`)
- `quizQuestions`: `Question[]` — 10 randomly shuffled questions for the active session.
- `currentQuestion`: `number` — 0-based index (`0`–`9`) of the active question.
- `score`: `number` — Total correct answers in the current round.
- `showResult`: `boolean` — Toggles between active question view and final score view.
- `wrongAnswers`: `WrongAnswer[]` — List of missed questions (`question`, `yourAnswer`, `correctAnswer`, `explanation`).

## 3. Planned Future Fields (Phase 4+)
- `category`: `"science" | "animals" | "geography" | "math" | "general"`
- `difficulty`: `"easy" | "medium" | "hard"`
- `localStorage["kids_genius_high_score"]`: `{ bestScore: number, gamesPlayed: number }`
