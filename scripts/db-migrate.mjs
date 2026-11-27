import path from "node:path";
import { NetlifyDB } from "@netlify/database-dev";

const dbDirectory = path.resolve(process.cwd(), ".netlify", "db");
const migrationsDir = path.resolve(process.cwd(), "netlify", "database", "migrations");

const db = new NetlifyDB({ directory: dbDirectory });

try {
  await db.start();
  const applied = await db.applyMigrations(migrationsDir);
  if (applied.length === 0) {
    console.log("Local Netlify Database is already up to date.");
  } else {
    console.log(`Applied ${applied.length} migration(s):`, applied.join(", "));
  }
} finally {
  await db.stop();
}
