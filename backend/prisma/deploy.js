import { execSync } from "node:child_process";

try {
  execSync("npx prisma migrate deploy", { stdio: "inherit" });
} catch {
  console.log("Resolving previously failed 20261127000000_init migration attempt and retrying...");
  execSync("npx prisma migrate resolve --rolled-back 20261127000000_init", {
    stdio: "inherit",
  });
  execSync("npx prisma migrate deploy", { stdio: "inherit" });
}

execSync("node prisma/seed.js", { stdio: "inherit" });
