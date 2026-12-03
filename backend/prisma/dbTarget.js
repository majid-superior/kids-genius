import path from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const BACKEND_ROOT = path.resolve(__dirname, "..");

// Always load backend/.env regardless of where npm run is invoked from
dotenv.config({ path: path.join(BACKEND_ROOT, ".env") });

export function maskDatabaseUrl(rawUrl) {
  if (!rawUrl) return "(not set)";
  try {
    const parsed = new URL(rawUrl);
    if (parsed.password) {
      parsed.password = "****";
    }
    return parsed.toString();
  } catch {
    return "(invalid URL format)";
  }
}

function isValidPostgresUrl(url) {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  return trimmed.startsWith("postgres://") || trimmed.startsWith("postgresql://");
}

/**
 * Resolves the target database ("local" | "live" | "current") and its connection URL.
 *
 * Supported CLI flags:
 *   --local    Use local DB without prompting
 *   --live     Use live DB without prompting
 *   --current  Use process.env.DATABASE_URL directly (for Railway / CI deploys)
 *   --yes      Skip confirmation prompt for destructive live operations
 */
export async function resolveDatabaseTarget(
  actionLabel = "OPERATION",
  { confirmLiveMessage = null } = {}
) {
  const args = new Set(process.argv.slice(2));

  if (args.has("--current")) {
    const url = (process.env.DATABASE_URL || "").trim();
    if (!isValidPostgresUrl(url)) {
      throw new Error(
        "DATABASE_URL is missing or invalid in the current environment."
      );
    }
    return { target: "current", label: "CURRENT", url };
  }

  let choice = null;
  if (args.has("--local")) {
    choice = "local";
  } else if (args.has("--live")) {
    choice = "live";
  }

  const rl = createInterface({ input, output });
  try {
    if (!choice) {
      console.log("");
      console.log("========================================");
      console.log(`  Kids Genius - Database ${actionLabel}`);
      console.log("========================================");
      console.log("  1) Local");
      console.log("  2) Live");
      console.log("");

      while (!choice) {
        const answer = (await rl.question("Select database (1: Local, 2: Live): "))
          .trim()
          .toLowerCase();

        if (answer === "1" || answer === "local") {
          choice = "local";
        } else if (answer === "2" || answer === "live") {
          choice = "live";
        } else {
          console.log('Invalid selection. Please enter "1" for Local or "2" for Live.');
        }
      }
    }

    if (choice === "local") {
      const localUrl = (
        process.env.LOCAL_DATABASE_URL ||
        process.env.DATABASE_URL ||
        ""
      ).trim();

      if (!isValidPostgresUrl(localUrl)) {
        throw new Error(
          "Local database URL is not configured. Set DATABASE_URL (or LOCAL_DATABASE_URL) in backend/.env."
        );
      }

      return { target: "local", label: "LOCAL", url: localUrl };
    }

    // Live database selection
    let liveUrl = (process.env.LIVE_DATABASE_URL || "").trim();

    if (!isValidPostgresUrl(liveUrl)) {
      console.log("");
      console.log("LIVE_DATABASE_URL is not set in backend/.env.");
      console.log(
        'Tip: Add LIVE_DATABASE_URL="postgresql://..." (your Railway public Postgres URL) to backend/.env.'
      );

      if (!input.isTTY) {
        throw new Error("LIVE_DATABASE_URL is missing in backend/.env.");
      }

      const pasted = (
        await rl.question("Paste Live PostgreSQL URL now (or press Enter to cancel): ")
      )
        .trim()
        .replace(/^["']|["']$/g, "");

      if (!pasted) {
        console.log("Operation cancelled.");
        return { cancelled: true };
      }

      if (!isValidPostgresUrl(pasted)) {
        throw new Error(
          "Invalid PostgreSQL URL. It must start with postgresql:// or postgres://."
        );
      }

      liveUrl = pasted;
    }

    if (confirmLiveMessage && !args.has("--yes")) {
      console.log("");
      console.log(`Target : LIVE`);
      console.log(`DB URL : ${maskDatabaseUrl(liveUrl)}`);
      console.log("");
      const confirm = (await rl.question(confirmLiveMessage)).trim().toLowerCase();
      if (confirm !== "y" && confirm !== "yes") {
        console.log("Operation cancelled.");
        return { cancelled: true };
      }
    }

    return { target: "live", label: "LIVE", url: liveUrl };
  } finally {
    rl.close();
  }
}
