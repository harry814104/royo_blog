#!/usr/bin/env node
// 自動檢查 content/journal/*.md，幫沒有 id（或 id 為空）的文章補上固定 6 碼隨機短碼。

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const JOURNAL_DIR = path.join(process.cwd(), "content", "journal");
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const ID_LENGTH = 6;

export function generateShortId(used) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const bytes = crypto.randomBytes(ID_LENGTH);
    let id = "";
    for (let i = 0; i < ID_LENGTH; i += 1) {
      id += ALPHABET[bytes[i] % ALPHABET.length];
    }
    if (!used.has(id)) {
      used.add(id);
      return id;
    }
  }
  throw new Error("無法產生不重複的文章短碼");
}

export function listJournalFiles() {
  if (!fs.existsSync(JOURNAL_DIR)) return [];
  return fs
    .readdirSync(JOURNAL_DIR, { withFileTypes: true })
    .filter(
      (e) =>
        e.isFile() &&
        !e.name.startsWith("_") &&
        e.name.toLowerCase() !== "readme.md" &&
        /\.mdx?$/i.test(e.name)
    )
    .map((e) => path.join(JOURNAL_DIR, e.name));
}

function extractFrontmatter(raw) {
  const match = raw.match(/^(---\r?\n)([\s\S]*?)(\r?\n---(?:\r?\n|$))/);
  if (!match) return null;
  return {
    open: match[1],
    body: match[2],
    close: match[3],
    rest: raw.slice(match[0].length),
  };
}

function parseIdFromFrontmatter(fmBody) {
  const match = fmBody.match(/^id:\s*(.*)$/m);
  if (!match) return { found: false, value: "" };
  // 去掉行尾註解與引號
  const withoutComment = match[1].replace(/\s+#.*$/, "").trim();
  const value = withoutComment.replace(/^["']|["']$/g, "").trim();
  return { found: true, value };
}

export function collectExistingIds() {
  const used = new Set();
  for (const file of listJournalFiles()) {
    const raw = fs.readFileSync(file, "utf8");
    const fm = extractFrontmatter(raw);
    if (!fm) continue;
    const { value } = parseIdFromFrontmatter(fm.body);
    if (value) used.add(value.toLowerCase());
  }
  return used;
}

function run() {
  const files = listJournalFiles();
  if (files.length === 0) {
    console.log("content/journal/ 目前沒有需要檢查的文章。");
    return;
  }

  const used = collectExistingIds();
  let updated = 0;

  for (const file of files) {
    const raw = fs.readFileSync(file, "utf8");
    const fm = extractFrontmatter(raw);
    const eol = raw.includes("\r\n") ? "\r\n" : "\n";

    if (!fm) {
      const id = generateShortId(used);
      const next = `---${eol}id: "${id}"${eol}---${eol}${eol}${raw}`;
      fs.writeFileSync(file, next, "utf8");
      console.log(`+ ${path.basename(file)} → id: ${id}`);
      updated += 1;
      continue;
    }

    const { found, value } = parseIdFromFrontmatter(fm.body);
    if (value) continue;

    const id = generateShortId(used);
    const nextFmBody = found
      ? fm.body.replace(/^id:.*$/m, `id: "${id}"`)
      : `id: "${id}"${eol}${fm.body}`;
    const next = `${fm.open}${nextFmBody}${fm.close}${fm.rest}`;
    fs.writeFileSync(file, next, "utf8");
    console.log(`+ ${path.basename(file)} → id: ${id}`);
    updated += 1;
  }

  if (updated === 0) {
    console.log("所有文章皆已有 id，無需異動。");
  }
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  run();
}
