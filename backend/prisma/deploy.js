import { execSync } from "node:child_process";

try {
  execSync("npx prisma migrate deploy", { stdio: "inherit" });
} catch (err) {
  const details = `${err?.message || ""} ${err?.stderr || ""}`;
  if (details.includes("20261127000000_init")) {
    console.log(
      "Resolving previously failed 20261127000000_init migration attempt and retrying..."
    );
    execSync("npx prisma migrate resolve --rolled-back 20261127000000_init", {
      stdio: "inherit",
    });
    execSync("npx prisma migrate deploy", { stdio: "inherit" });
  } else {
    console.error("Prisma migrate deploy failed:", err?.message || err);
    process.exit(1);
  }
}

execSync("node prisma/seed.js", { stdio: "inherit" });
