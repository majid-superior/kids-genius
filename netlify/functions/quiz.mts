import type { Config, Context } from "@netlify/functions";
import { getDb } from "../lib/db.mts";
import { getCurrentUser } from "../lib/session.mts";

interface QuestionRow {
  id: number;
  question: string;
  option1: string;
  option2: string;
  option3: string;
  option4: string;
  ans: number;
  definition: string;
  category: string;
}

export default async (req: Request, context: Context) => {
  const resource = context.params.resource;
  const db = getDb();

  try {
    if (resource === "questions" && req.method === "GET") {
      const url = new URL(req.url);
      const category = (url.searchParams.get("category") ?? "All").trim();
      const limitParam = Number(url.searchParams.get("limit") ?? 10);
      const limit = Number.isFinite(limitParam) && limitParam > 0 && limitParam <= 50 ? limitParam : 10;

      const categoryRows = await db.sql<{ category: string }>`
        SELECT DISTINCT category
        FROM questions
        WHERE is_active = TRUE
        ORDER BY category ASC
      `;
      const categories = categoryRows.map((r) => r.category);

      const questions =
        category && category !== "All"
          ? await db.sql<QuestionRow>`
              SELECT id, question, option1, option2, option3, option4, ans, definition, category
              FROM questions
              WHERE is_active = TRUE AND category = ${category}
              ORDER BY RANDOM()
              LIMIT ${limit}
            `
          : await db.sql<QuestionRow>`
              SELECT id, question, option1, option2, option3, option4, ans, definition, category
              FROM questions
              WHERE is_active = TRUE
              ORDER BY RANDOM()
              LIMIT ${limit}
            `;

      return Response.json({ questions, categories });
    }

    if (resource === "attempts" && req.method === "POST") {
      const user = await getCurrentUser(req);
      if (!user) {
        return Response.json({ error: "Sign in required to save scores." }, { status: 401 });
      }

      const body = await req.json().catch(() => ({}));
      const score = Number(body.score);
      const totalQuestions = Number(body.totalQuestions);
      const category = String(body.category ?? "All").trim() || "All";
      const wrongAnswers = Array.isArray(body.wrongAnswers) ? body.wrongAnswers : [];

      if (!Number.isInteger(score) || score < 0 || !Number.isInteger(totalQuestions) || totalQuestions <= 0) {
        return Response.json({ error: "Invalid quiz score payload." }, { status: 400 });
      }

      const wrongAnswersJson = JSON.stringify(wrongAnswers);
      const [attempt] = await db.sql`
        INSERT INTO quiz_attempts (user_id, category, score, total_questions, wrong_answers)
        VALUES (${user.id}, ${category}, ${score}, ${totalQuestions}, ${wrongAnswersJson}::jsonb)
        RETURNING id, category, score, total_questions, wrong_answers, completed_at
      `;

      return Response.json({ attempt }, { status: 201 });
    }

    if (resource === "history" && req.method === "GET") {
      const user = await getCurrentUser(req);
      if (!user) {
        return Response.json({ error: "Sign in required." }, { status: 401 });
      }

      const [stats] = await db.sql<{
        total_attempts: number;
        best_score: number;
        avg_percent: number;
      }>`
        SELECT
          COUNT(*)::int AS total_attempts,
          COALESCE(MAX(score), 0)::int AS best_score,
          COALESCE(ROUND(AVG((score::numeric / NULLIF(total_questions, 0)) * 100)), 0)::int AS avg_percent
        FROM quiz_attempts
        WHERE user_id = ${user.id}
      `;

      const attempts = await db.sql`
        SELECT id, category, score, total_questions, wrong_answers, completed_at
        FROM quiz_attempts
        WHERE user_id = ${user.id}
        ORDER BY completed_at DESC
        LIMIT 25
      `;

      return Response.json({ stats, attempts });
    }

    return Response.json({ error: "Not found" }, { status: 404 });
  } catch (err) {
    console.error("Quiz API error:", err);
    return Response.json(
      { error: "Failed to process quiz request." },
      { status: 500 }
    );
  }
};

export const config: Config = {
  path: "/api/quiz/:resource",
};
