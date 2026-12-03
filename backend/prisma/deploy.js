import { execSync } from "node:child_process";

console.log("Syncing finalized Prisma schema to database...");
execSync("npx prisma db push --skip-generate", { stdio: "inherit" });

console.log("Ensuring admin user, categories, and questions are seeded...");
execSync("node prisma/seed.js --current", { stdio: "inherit" });
