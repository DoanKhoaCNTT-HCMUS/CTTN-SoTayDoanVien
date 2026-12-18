import fs from "node:fs";
import zlib from "node:zlib";

interface ZipEntry {
  name: string;
  compressionMethod: number;
  compressedSize: number;
  localHeaderOffset: number;
}

function readZipEntries(buffer: Buffer): ZipEntry[] {
  // Tìm End of Central Directory (0x06054b50) quét ngược từ cuối file
  const minOffset = Math.max(0, buffer.length - 65557);
  let eocdOffset = -1;
  for (let i = buffer.length - 22; i >= minOffset; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error("Không tìm thấy cấu trúc ZIP hợp lệ.");
  }

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);

  const entries: ZipEntry[] = [];
  let cursor = cdOffset;
  for (let i = 0; i < totalEntries && cursor + 46 <= buffer.length; i++) {
    if (buffer.readUInt32LE(cursor) !== 0x02014b50) {
      break;
    }
    const compressionMethod = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const fileNameLength = buffer.readUInt16LE(cursor + 28);
    const extraFieldLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = buffer.readUInt32LE(cursor + 42);
    const name = buffer.toString("utf8", cursor + 46, cursor + 46 + fileNameLength);

    entries.push({
      name,
      compressionMethod,
      compressedSize,
      localHeaderOffset,
    });

    cursor += 46 + fileNameLength + extraFieldLength + commentLength;
  }

  return entries;
}

function extractZipEntry(buffer: Buffer, entry: ZipEntry): Buffer {
  const offset = entry.localHeaderOffset;
  if (offset + 30 > buffer.length || buffer.readUInt32LE(offset) !== 0x04034b50) {
    throw new Error(`Local header không hợp lệ cho entry ${entry.name}`);
  }
  const fileNameLength = buffer.readUInt16LE(offset + 26);
  const extraLength = buffer.readUInt16LE(offset + 28);
  const dataStart = offset + 30 + fileNameLength + extraLength;
  const compressedData = buffer.subarray(dataStart, dataStart + entry.compressedSize);

  if (entry.compressionMethod === 0) {
    return compressedData;
  }
  if (entry.compressionMethod === 8) {
    return zlib.inflateRawSync(compressedData);
  }
  throw new Error(`Phương thức nén ZIP không hỗ trợ (${entry.compressionMethod}) cho ${entry.name}`);
}

export function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16))
    )
    .replace(/&#([0-9]+);/g, (_m, dec: string) =>
      String.fromCodePoint(Number.parseInt(dec, 10))
    );
}

/**
 * Trích xuất văn bản thuần từ file .docx bằng parser ZIP + XML thuần Node.
 */
export function extractDocxText(filePath: string): string {
  const buf = fs.readFileSync(filePath);
  const entries = readZipEntries(buf);
  const docEntry = entries.find((e) => e.name === "word/document.xml");
  if (!docEntry) {
    return "";
  }
  const xml = extractZipEntry(buf, docEntry).toString("utf8");
  const paragraphs = xml.split(/<\/w:p>/i);
  const lines: string[] = [];

  for (const rawPara of paragraphs) {
    const normalizedPara = rawPara
      .replace(/<w:tab[^>]*\/>/gi, "\t")
      .replace(/<w:br[^>]*\/>/gi, "\n");

    const textParts: string[] = [];
    const runRegex = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/gi;
    let match: RegExpExecArray | null;
    while ((match = runRegex.exec(normalizedPara)) !== null) {
      textParts.push(decodeXmlEntities(match[1]));
    }

    const joined = textParts
      .join("")
      .split("\n")
      .map((l) => l.replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .join("\n");

    if (joined) {
      lines.push(joined);
    }
  }

  return lines.join("\n");
}

function extractSharedStrings(buf: Buffer, entries: ZipEntry[]): string[] {
  const sharedEntry = entries.find((e) => e.name === "xl/sharedStrings.xml");
  if (!sharedEntry) return [];
  const xml = extractZipEntry(buf, sharedEntry).toString("utf8");
  const results: string[] = [];
  const siRegex = /<si[^>]*>([\s\S]*?)<\/si>/gi;
  let siMatch: RegExpExecArray | null;
  while ((siMatch = siRegex.exec(xml)) !== null) {
    const siBody = siMatch[1];
    const tParts: string[] = [];
    const tRegex = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/gi;
    let tMatch: RegExpExecArray | null;
    while ((tMatch = tRegex.exec(siBody)) !== null) {
      tParts.push(decodeXmlEntities(tMatch[1]));
    }
    results.push(tParts.join("").trim());
  }
  return results;
}

/**
 * Trích xuất nội dung bảng tính từ file .xlsx bằng parser ZIP + XML thuần Node.
 */
export function extractXlsxText(filePath: string): string {
  const buf = fs.readFileSync(filePath);
  const entries = readZipEntries(buf);
  const sharedStrings = extractSharedStrings(buf, entries);

  const sheetEntries = entries
    .filter((e) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(e.name))
    .sort((a, b) => {
      const na = Number(a.name.match(/\d+/)?.[0] ?? 0);
      const nb = Number(b.name.match(/\d+/)?.[0] ?? 0);
      return na - nb;
    });

  if (sheetEntries.length === 0) return "";

  const allSheetBlocks: string[] = [];

  for (let sIdx = 0; sIdx < sheetEntries.length; sIdx++) {
    const xml = extractZipEntry(buf, sheetEntries[sIdx]).toString("utf8");
    const rowLines: string[] = [];
    const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/gi;
    let rowMatch: RegExpExecArray | null;

    while ((rowMatch = rowRegex.exec(xml)) !== null) {
      const rowXml = rowMatch[1];
      const cells: string[] = [];
      const cellRegex = /<c\b([^>]*)>([\s\S]*?)<\/c>/gi;
      let cellMatch: RegExpExecArray | null;

      while ((cellMatch = cellRegex.exec(rowXml)) !== null) {
        const attrs = cellMatch[1];
        const cellBody = cellMatch[2];
        const typeMatch = /\bt="([^"]+)"/i.exec(attrs);
        const cellType = typeMatch ? typeMatch[1] : "";

        let val = "";
        if (cellType === "inlineStr") {
          const tParts: string[] = [];
          const tRegex = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/gi;
          let tm: RegExpExecArray | null;
          while ((tm = tRegex.exec(cellBody)) !== null) {
            tParts.push(decodeXmlEntities(tm[1]));
          }
          val = tParts.join("").trim();
        } else {
          const vMatch = /<v[^>]*>([\s\S]*?)<\/v>/i.exec(cellBody);
          const rawV = vMatch ? decodeXmlEntities(vMatch[1]).trim() : "";
          if (cellType === "s" && rawV !== "") {
            const idx = Number(rawV);
            val = Number.isInteger(idx) && sharedStrings[idx] !== undefined ? sharedStrings[idx] : "";
          } else {
            val = rawV;
          }
        }

        if (val) {
          cells.push(val.replace(/\s+/g, " ").trim());
        }
      }

      if (cells.length > 0) {
        rowLines.push(cells.join(" | "));
      }
    }

    if (rowLines.length > 0) {
      if (sheetEntries.length > 1) {
        allSheetBlocks.push(`--- Trang tính ${sIdx + 1} ---\n${rowLines.join("\n")}`);
      } else {
        allSheetBlocks.push(rowLines.join("\n"));
      }
    }
  }

  return allSheetBlocks.join("\n\n");
}

/**
 * Loại bỏ header chuyển tiếp Gmail (Cc, Đến, Người gửi, danh sách email cá nhân)
 * để tránh đưa thông tin cá nhân vào Kho tri thức & chỉ mục RAG.
 */
export function stripEmailHeaders(text: string): string {
  const lines = text.split(/\r?\n/);

  // Nếu có dòng mở đầu nội dung thật (Tiêu đề / Kính gửi / Chào các...) trong 25 dòng đầu -> cắt từ đó
  let startIdx = 0;
  const searchLimit = Math.min(lines.length, 30);
  for (let i = 0; i < searchLimit; i++) {
    const trimmed = lines[i].trim();
    if (/^(Tiêu đề|Kính gửi|Chào các|Thân gửi|THÔNG BÁO|KẾ HOẠCH|PHƯƠNG ÁN)/i.test(trimmed)) {
      startIdx = i;
      break;
    }
  }

  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const cleaned: string[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Bỏ qua các dòng header email hoặc dòng chứa nhiều địa chỉ email cá nhân
    if (/^(Đến|Cc|Bcc|Từ|Người gửi|Ngày gửi|Gmail|Subject|To|From)\s*:/i.test(line)) {
      continue;
    }
    if (/^Gmail\s*-/i.test(line) || /thư đã chuyển tiếp/i.test(line)) {
      continue;
    }
    const emailMatches = line.match(emailRegex);
    if (emailMatches && emailMatches.length >= 2) {
      continue;
    }
    if (
      emailMatches &&
      emailMatches.length === 1 &&
      /<[^>]+@[^>]+>/.test(line)
    ) {
      continue;
    }

    cleaned.push(line);
  }

  return cleaned.join("\n");
}
