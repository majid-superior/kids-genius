import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { categoriesData } from "./categoriesData.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const bankDir = path.join(__dirname, "questionBank");

export { categoriesData };

export function loadQuestionsData() {
  const all = [];
  for (const cat of categoriesData) {
    const filePath = path.join(bankDir, `${cat.slug}.json`);
    if (!fs.existsSync(filePath)) continue;
    const items = JSON.parse(fs.readFileSync(filePath, "utf8"));
    for (const q of items) {
      all.push({
        categorySlug: cat.slug,
        question: String(q.question).trim(),
        option1: String(q.option1).trim(),
        option2: String(q.option2).trim(),
        option3: String(q.option3).trim(),
        option4: String(q.option4).trim(),
        ans: Number(q.ans),
        definition: String(q.definition).trim(),
      });
    }
  }
  return all;
}

export const questionsData = loadQuestionsData();
