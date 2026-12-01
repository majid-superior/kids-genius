import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { categoriesData } from "./categoriesData.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const bankDir = path.join(__dirname, "questionBank");
const MIN_PER_CATEGORY = 250;

const targetSlugs = process.argv.slice(2);
const categoriesToCheck =
  targetSlugs.length > 0
    ? categoriesData.filter((c) => targetSlugs.includes(c.slug))
    : categoriesData;

if (targetSlugs.length > 0 && categoriesToCheck.length !== targetSlugs.length) {
  const known = new Set(categoriesData.map((c) => c.slug));
  const unknown = targetSlugs.filter((s) => !known.has(s));
  console.error("Unknown category slugs:", unknown.join(", "));
  process.exit(1);
}

const globalQuestions = new Map();
let totalQuestions = 0;
let hasError = false;

for (const cat of categoriesToCheck) {
  const filePath = path.join(bankDir, `${cat.slug}.json`);
  if (!fs.existsSync(filePath)) {
    console.error(`[MISSING] ${cat.slug}: ${filePath} not found`);
    hasError = true;
    continue;
  }

  let items;
  try {
    items = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (err) {
    console.error(`[INVALID JSON] ${cat.slug}: ${err.message}`);
    hasError = true;
    continue;
  }

  if (!Array.isArray(items)) {
    console.error(`[INVALID FORMAT] ${cat.slug}: root must be an array`);
    hasError = true;
    continue;
  }

  let catErrors = 0;
  const localSet = new Set();

  for (let i = 0; i < items.length; i++) {
    const q = items[i];
    const prefix = `[${cat.slug} #${i}]`;
    if (!q || typeof q !== "object") {
      console.error(`${prefix} Not an object`);
      catErrors++;
      continue;
    }

    const text = String(q.question || "").trim();
    const o1 = String(q.option1 ?? "").trim();
    const o2 = String(q.option2 ?? "").trim();
    const o3 = String(q.option3 ?? "").trim();
    const o4 = String(q.option4 ?? "").trim();
    const def = String(q.definition || "").trim();
    const ans = q.ans;

    if (text.length < 8) {
      console.error(`${prefix} Question too short: "${text}"`);
      catErrors++;
    }
    if (!o1 || !o2 || !o3 || !o4) {
      console.error(`${prefix} Empty option in "${text}"`);
      catErrors++;
    }
    const optsLower = new Set([o1, o2, o3, o4].map((x) => x.toLowerCase()));
    if (optsLower.size < 4) {
      console.error(`${prefix} Duplicate options in "${text}"`);
      catErrors++;
    }
    if (!Number.isInteger(ans) || ans < 1 || ans > 4) {
      console.error(`${prefix} Invalid ans (${ans}) in "${text}"`);
      catErrors++;
    }
    if (def.length < 10) {
      console.error(`${prefix} Definition too short in "${text}"`);
      catErrors++;
    }

    const norm = text.toLowerCase().replace(/\s+/g, " ");
    if (localSet.has(norm)) {
      console.error(`${prefix} Duplicate in category: "${text}"`);
      catErrors++;
    } else {
      localSet.add(norm);
    }

    if (globalQuestions.has(norm)) {
      console.error(
        `${prefix} Global duplicate with [${globalQuestions.get(norm)}]: "${text}"`
      );
      catErrors++;
    } else {
      globalQuestions.set(norm, cat.slug);
    }

    if (catErrors >= 10) {
      console.error(`[${cat.slug}] Too many errors, stopping category check.`);
      break;
    }
  }

  if (items.length < MIN_PER_CATEGORY) {
    console.error(
      `[TOO FEW] ${cat.slug}: has ${items.length}, needs >= ${MIN_PER_CATEGORY}`
    );
    hasError = true;
  }

  if (catErrors > 0) {
    hasError = true;
  } else if (items.length >= MIN_PER_CATEGORY) {
    console.log(`[OK] ${cat.slug}: ${items.length} unique valid questions`);
  }

  totalQuestions += items.length;
}

console.log(
  `\nSummary: checked ${categoriesToCheck.length} categories, ${totalQuestions} total questions (${globalQuestions.size} unique).`
);

if (hasError) {
  process.exit(1);
}
