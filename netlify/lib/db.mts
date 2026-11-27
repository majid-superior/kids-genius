import { getDatabase } from "@netlify/database";

let dbInstance: ReturnType<typeof getDatabase> | null = null;

export function getDb() {
  if (!dbInstance) {
    dbInstance = getDatabase();
  }
  return dbInstance;
}
