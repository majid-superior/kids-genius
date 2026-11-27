import type { Config, Context } from "@netlify/functions";
import { getDb } from "../lib/db.mts";
import { getCurrentUser } from "../lib/session.mts";

function validateQuestionPayload(body: Record<string, unknown>) {
  const question = String(body.question ?? "").trim();
  const option1 = String(body.option1 ?? "").trim();
  const option2 = String(body.option2 ?? "").trim();
  const option3 = String(body.option3 ?? "").trim();
  const option4 = String(body.option4 ?? "").trim();
  const ans = Number(body.ans);
  const definition = String(body.definition ?? "").trim();
  const category = String(body.category ?? "General").trim() || "General";
  const isActive = body.is_active === undefined ? true : Boolean(body.is_active);

  if (!question || !option1 || !option2 || !option3 || !option4 || !definition) {
    return { error: "Question, all 4 options, and explanation are required." };
  }
  if (!Number.isInteger(ans) || ans < 1 || ans > 4) {
    return { error: "Correct answer (ans) must be a number between 1 and 4." };
  }

  return {
    data: { question, option1, option2, option3, option4, ans, definition, category, isActive },
  };
}

export default async (req: Request, context: Context) => {
  const currentUser = await getCurrentUser(req).catch(() => null);
  if (!currentUser) {
    return Response.json({ error: "Authentication required." }, { status: 401 });
  }
  if (currentUser.role !== "admin") {
    return Response.json({ error: "Admin access required." }, { status: 403 });
  }

  const { resource, id } = context.params;
  const db = getDb();

  try {
    // 1. Overview Stats
    if (resource === "stats" && !id && req.method === "GET") {
      const [counts] = await db.sql`
        SELECT
          (SELECT COUNT(*)::int FROM users) AS total_users,
          (SELECT COUNT(*)::int FROM users WHERE role = 'admin') AS total_admins,
          (SELECT COUNT(*)::int FROM questions) AS total_questions,
          (SELECT COUNT(*)::int FROM questions WHERE is_active = TRUE) AS active_questions,
          (SELECT COUNT(*)::int FROM quiz_attempts) AS total_attempts,
          (SELECT COALESCE(ROUND(AVG((score::numeric / NULLIF(total_questions, 0)) * 100)), 0)::int FROM quiz_attempts) AS avg_score_percent
      `;

      const recentAttempts = await db.sql`
        SELECT
          qa.id,
          qa.category,
          qa.score,
          qa.total_questions,
          qa.completed_at,
          u.name AS user_name,
          u.email AS user_email
        FROM quiz_attempts qa
        JOIN users u ON u.id = qa.user_id
        ORDER BY qa.completed_at DESC
        LIMIT 10
      `;

      return Response.json({ stats: counts, recentAttempts });
    }

    // 2. Questions CRUD
    if (resource === "questions" && !id && req.method === "GET") {
      const url = new URL(req.url);
      const category = (url.searchParams.get("category") ?? "All").trim();
      const search = (url.searchParams.get("search") ?? "").trim();
      const searchPattern = `%${search}%`;

      const questions =
        category !== "All" && search
          ? await db.sql`
              SELECT id, question, option1, option2, option3, option4, ans, definition, category, is_active, created_at
              FROM questions
              WHERE category = ${category} AND question ILIKE ${searchPattern}
              ORDER BY id DESC
            `
          : category !== "All"
            ? await db.sql`
                SELECT id, question, option1, option2, option3, option4, ans, definition, category, is_active, created_at
                FROM questions
                WHERE category = ${category}
                ORDER BY id DESC
              `
            : search
              ? await db.sql`
                  SELECT id, question, option1, option2, option3, option4, ans, definition, category, is_active, created_at
                  FROM questions
                  WHERE question ILIKE ${searchPattern}
                  ORDER BY id DESC
                `
              : await db.sql`
                  SELECT id, question, option1, option2, option3, option4, ans, definition, category, is_active, created_at
                  FROM questions
                  ORDER BY id DESC
                `;

      const categoryRows = await db.sql<{ category: string }>`
        SELECT DISTINCT category FROM questions ORDER BY category ASC
      `;

      return Response.json({
        questions,
        categories: categoryRows.map((r) => r.category),
      });
    }

    if (resource === "questions" && !id && req.method === "POST") {
      const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      const validated = validateQuestionPayload(body);
      if ("error" in validated) {
        return Response.json({ error: validated.error }, { status: 400 });
      }
      const d = validated.data;
      const [created] = await db.sql`
        INSERT INTO questions (question, option1, option2, option3, option4, ans, definition, category, is_active)
        VALUES (${d.question}, ${d.option1}, ${d.option2}, ${d.option3}, ${d.option4}, ${d.ans}, ${d.definition}, ${d.category}, ${d.isActive})
        RETURNING *
      `;
      return Response.json({ question: created }, { status: 201 });
    }

    if (resource === "questions" && id && req.method === "PUT") {
      const questionId = Number(id);
      if (!Number.isInteger(questionId)) {
        return Response.json({ error: "Invalid question ID." }, { status: 400 });
      }
      const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      const validated = validateQuestionPayload(body);
      if ("error" in validated) {
        return Response.json({ error: validated.error }, { status: 400 });
      }
      const d = validated.data;
      const [updated] = await db.sql`
        UPDATE questions
        SET
          question = ${d.question},
          option1 = ${d.option1},
          option2 = ${d.option2},
          option3 = ${d.option3},
          option4 = ${d.option4},
          ans = ${d.ans},
          definition = ${d.definition},
          category = ${d.category},
          is_active = ${d.isActive}
        WHERE id = ${questionId}
        RETURNING *
      `;
      if (!updated) {
        return Response.json({ error: "Question not found." }, { status: 404 });
      }
      return Response.json({ question: updated });
    }

    if (resource === "questions" && id && req.method === "DELETE") {
      const questionId = Number(id);
      if (!Number.isInteger(questionId)) {
        return Response.json({ error: "Invalid question ID." }, { status: 400 });
      }
      const [deleted] = await db.sql`
        DELETE FROM questions WHERE id = ${questionId} RETURNING id
      `;
      if (!deleted) {
        return Response.json({ error: "Question not found." }, { status: 404 });
      }
      return Response.json({ deletedId: deleted.id });
    }

    // 3. Users Management
    if (resource === "users" && !id && req.method === "GET") {
      const users = await db.sql`
        SELECT
          u.id,
          u.name,
          u.email,
          u.role,
          u.created_at,
          COUNT(qa.id)::int AS attempts_count,
          COALESCE(MAX(qa.score), 0)::int AS best_score
        FROM users u
        LEFT JOIN quiz_attempts qa ON qa.user_id = u.id
        GROUP BY u.id
        ORDER BY u.created_at DESC
      `;
      return Response.json({ users });
    }

    if (resource === "users" && id && (req.method === "PATCH" || req.method === "PUT")) {
      const targetUserId = Number(id);
      if (!Number.isInteger(targetUserId)) {
        return Response.json({ error: "Invalid user ID." }, { status: 400 });
      }
      const body = await req.json().catch(() => ({}));
      const role = body.role;
      if (role !== "student" && role !== "admin") {
        return Response.json({ error: "Role must be 'student' or 'admin'." }, { status: 400 });
      }
      if (targetUserId === currentUser.id && role !== "admin") {
        return Response.json(
          { error: "You cannot remove your own admin role." },
          { status: 400 }
        );
      }

      const [updatedUser] = await db.sql`
        UPDATE users
        SET role = ${role}
        WHERE id = ${targetUserId}
        RETURNING id, name, email, role, created_at
      `;
      if (!updatedUser) {
        return Response.json({ error: "User not found." }, { status: 404 });
      }
      return Response.json({ user: updatedUser });
    }

    return Response.json({ error: "Not found" }, { status: 404 });
  } catch (err) {
    console.error("Admin API error:", err);
    return Response.json({ error: "Server error processing admin request." }, { status: 500 });
  }
};

export const config: Config = {
  path: ["/api/admin/:resource", "/api/admin/:resource/:id"],
};
