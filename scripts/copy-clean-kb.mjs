import fs from "node:fs";
import path from "node:path";

const ROOT_DIR = process.cwd();
const SOURCE_KB = path.resolve(ROOT_DIR, "..", "knowledge-base");
const TARGET_DIR = path.join(ROOT_DIR, "kb-assets");

const ALLOWED_PDFS = new Set([
  "TN&TTTTLTLB/199-QD-DTN.pdf",
  "TN&TTTTLTLB/273-TB-DTN.pdf",
]);

const TEXT_DOC_EXTS = new Set([".md", ".txt", ".docx", ".xlsx"]);

function normalizeAscii(input) {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase();
}

function shouldSkip(relPath, sizeBytes) {
  const norm = normalizeAscii(relPath);
  if (
    norm.includes("file responses") ||
    norm.includes("cau tra loi") ||
    norm.includes("dlsv") ||
    norm.includes("du lieu sinh vien") ||
    norm.includes("danh sach sinh vien") ||
    norm.includes("gop y dieu chinh")
  ) {
    return "PII / du lieu ca nhan hoac rong";
  }

  const ext = path.extname(relPath).toLowerCase();
  if (ext === ".pdf") {
    if (!ALLOWED_PDFS.has(relPath)) {
      return "PDF chua phien am";
    }
    return null;
  }

  if (!TEXT_DOC_EXTS.has(ext)) {
    return `Dinh dang bo qua (${ext})`;
  }

  if (ext === ".xlsx" && sizeBytes > 200 * 1024) {
    return "XLSX dung luong lon (>200KB, chan nguy co PII)";
  }

  return null;
}

function walkFiles(baseDir, currentDir, acc) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith("~$") || entry.name.startsWith(".")) continue;
    const full = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(baseDir, full, acc);
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, full).split(path.sep).join("/");
      acc.push(rel);
    }
  }
}

function main() {
  if (!fs.existsSync(SOURCE_KB)) {
    console.error(`Khong tim thay thu muc nguon: ${SOURCE_KB}`);
    process.exit(1);
  }

  if (fs.existsSync(TARGET_DIR)) {
    fs.rmSync(TARGET_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(TARGET_DIR, { recursive: true });

  const allFiles = [];
  walkFiles(SOURCE_KB, SOURCE_KB, allFiles);
  allFiles.sort();

  const copied = [];
  const skipped = [];
  let totalBytes = 0;

  for (const relPath of allFiles) {
    const srcPath = path.join(SOURCE_KB, ...relPath.split("/"));
    const stat = fs.statSync(srcPath);
    const reason = shouldSkip(relPath, stat.size);
    if (reason) {
      skipped.push({ relPath, reason });
      continue;
    }

    const dstPath = path.join(TARGET_DIR, ...relPath.split("/"));
    fs.mkdirSync(path.dirname(dstPath), { recursive: true });
    fs.copyFileSync(srcPath, dstPath);
    copied.push(relPath);
    totalBytes += stat.size;
  }

  console.log(`Copied ${copied.length} clean files (${(totalBytes / (1024 * 1024)).toFixed(2)} MB) to kb-assets/`);
  for (const f of copied) {
    console.log(`  [+] ${f}`);
  }
  console.log(`Skipped ${skipped.length} PII/binary/untranscribed files:`);
  for (const s of skipped) {
    console.log(`  [-] ${s.relPath} => ${s.reason}`);
  }
}

main();
