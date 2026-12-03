import { execSync } from "node:child_process";
import {
  BACKEND_ROOT,
  maskDatabaseUrl,
  resolveDatabaseTarget,
} from "./dbTarget.js";

async function main() {
  const result = await resolveDatabaseTarget("RESET", {
    confirmLiveMessage:
      "WARNING: This will permanently DELETE ALL DATA in the LIVE database. Continue? (y/N): ",
  });
  if (result.cancelled) return;
  const { label, url } = result;

  console.log("");
  console.log(`Target : ${label}`);
  console.log(`DB URL : ${maskDatabaseUrl(url)}`);
  console.log("");
  console.log(`Resetting ${label} database and applying finalized schema...`);

  execSync("npx prisma db push --force-reset --skip-generate", {
    cwd: BACKEND_ROOT,
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL: url,
    },
  });

  console.log("");
  console.log(
    `${label} database reset complete. All data has been deleted and the finalized schema is ready.`
  );
  console.log(
    'Run "npm run db:seed" to seed the Admin account, 50 categories, and all questions.'
  );
}

main().catch((error) => {
  console.error("Reset error:", error?.message || error);
  process.exit(1);
});
