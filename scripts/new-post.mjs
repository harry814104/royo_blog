#!/usr/bin/env node
// 一鍵建立新日誌：自動複製範本、帶入今天日期與不重複的 6 碼隨機短碼。
// 用法：
//   npm run new-post                     → 建立一般文章草稿
//   npm run new-post -- my-note          → 指定檔名關鍵字（2026-12-13-my-note.md）
//   npm run new-post -- --movie dune     → 使用電影心得範本

import fs from "node:fs";
import path from "node:path";
import { collectExistingIds, generateShortId } from "./ensure-post-ids.mjs";

const JOURNAL_DIR = path.join(process.cwd(), "content", "journal");
const TEMPLATES_DIR = path.join(JOURNAL_DIR, "_templates");

function todayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function sanitizeFileSlug(input) {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9\u4e00-\u9fff_-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const args = process.argv.slice(2);
const isMovie = args.includes("--movie") || args.includes("-m");
const nameArg = args.find((a) => !a.startsWith("-"));

const templateFile = path.join(TEMPLATES_DIR, isMovie ? "movie.md" : "post.md");
if (!fs.existsSync(templateFile)) {
  console.error(`找不到範本檔：${templateFile}`);
  process.exit(1);
}

const used = collectExistingIds();
const id = generateShortId(used);
const today = todayString();
const fileSuffix = nameArg ? sanitizeFileSlug(nameArg) || id : id;
const fileName = `${today}-${fileSuffix}.md`;
const destPath = path.join(JOURNAL_DIR, fileName);

if (fs.existsSync(destPath)) {
  console.error(`檔案已存在：content/journal/${fileName}`);
  process.exit(1);
}

let content = fs.readFileSync(templateFile, "utf8");
content = content.replace(/^id:.*$/m, `id: "${id}"`);
content = content.replace(/^date:.*$/m, `date: "${today}"`);

fs.writeFileSync(destPath, content, "utf8");

console.log(`已建立新文章草稿：content/journal/${fileName}`);
console.log(`對應網址：/journal/${id}`);
console.log("寫完後把開頭的 draft: true 刪掉並 push 即可發佈！");
