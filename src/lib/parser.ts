// ============================================================================
// MarchePublik — Document Parser
// ============================================================================

import type {
  ParsedDocument,
  DocumentType,
  BPUItem,
  DPGFItem,
} from "./types";
import AdmZipModule from "adm-zip";
const AdmZip = AdmZipModule as unknown as typeof import("adm-zip");
import * as mammoth from "mammoth";
import * as XLSX from "xlsx";
import fs from "fs";
import path from "path";

const UPLOAD_DIR = "/tmp/marchepublik_uploads";

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// ============================================================================
// File Format Detection
// ============================================================================

function getFileExtension(filename: string): string {
  return filename.split(".").pop()?.toLowerCase() || "";
}

function getFormatFromExtension(ext: string): ParsedDocument["format"] {
  switch (ext) {
    case "pdf":
      return "pdf";
    case "xlsx":
      return "xlsx";
    case "xls":
      return "xls";
    case "docx":
      return "docx";
    case "doc":
      return "doc";
    default:
      return "txt";
  }
}

// ============================================================================
// Document Type Identification
// ============================================================================

export function identifyDocumentType(text: string, filename: string): DocumentType {
  const upper = filename.toUpperCase();
  const textUpper = text.substring(0, 2000).toUpperCase();

  // Check filename first (more reliable)
  if (upper.includes("CCTP")) return "CCTP";
  if (upper.includes("CCAP")) return "CCAP";
  if (upper.includes("DPGF")) return "DPGF";
  if (upper.includes("BPU")) return "BPU";
  if (upper.includes("DQE")) return "DQE";
  if (upper.includes(" RC ") || upper.endsWith(" RC") || upper.includes("REGLEMENT")) return "RC";
  if (upper.includes("AE ") || upper.endsWith(" AE") || upper.includes("ACTE")) return "AE";
  if (upper.includes("DUME")) return "DUME";
  if (upper.includes("AVIS")) return "AVIS";

  // Check content
  if (textUpper.includes("CAHIER DES CLAUSES TECHNIQUES") || textUpper.includes("CLAUSETTECHNIQUE")) return "CCTP";
  if (textUpper.includes("CAHIER DES CLAUSES ADMINISTRATIVES") || textUpper.includes("CLAUSEADMINISTRATIVE")) return "CCAP";
  if (textUpper.includes("BORDEREAU DES PRIX") || textUpper.includes("BPU")) return "BPU";
  if (textUpper.includes("DETATPRÉSENTATIF") || textUpper.includes("DPGF")) return "DPGF";
  if (textUpper.includes("DETATQUANTITATIF")) return "DQE";
  if (textUpper.includes("RÈGLEMENT DE LA CONSULTATION") || textUpper.includes("REGLEMENT DE LA CONSULTATION")) return "RC";
  if (textUpper.includes("ACTE D'ENGAGEMENT") || textUpper.includes("ACTE DENGAGEMENT")) return "AE";

  // Check annexes
  if (upper.includes("ANNEXE")) return "ANNEXE";

  return "AUTRE";
}

// ============================================================================
// PDF Parsing (using pdfjs-dist)
// ============================================================================

export async function parsePDF(buffer: Buffer): Promise<{ text: string; pageCount: number }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfjsLib = require("pdfjs-dist/legacy/build/pdf.mjs");
    
    const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
    const pages: string[] = [];
    
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items
        .filter((item: { str: string }) => "str" in item)
        .map((item: { str: string }) => item.str)
        .join(" ");
      pages.push(strings);
    }
    
    return {
      text: pages.join("\n\n"),
      pageCount: doc.numPages,
    };
  } catch (error) {
    console.error("[Parser] PDF parse error:", error);
    // Fallback: extract text using raw buffer
    try {
      const text = buffer.toString("utf-8").replace(/[^\x20-\x7E\n\ràâäéèêëïîôùûüÿçœæÀÂÄÉÈÊËÏÎÔÙÛÜŸÇŒÆ]/g, "");
      return { text: text.substring(0, 50000), pageCount: 1 };
    } catch {
      return { text: "", pageCount: 0 };
    }
  }
}

// ============================================================================
// DOCX Parsing
// ============================================================================

export async function parseDOCX(buffer: Buffer): Promise<{ text: string }> {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return { text: result.value || "" };
  } catch (error) {
    console.error("[Parser] DOCX parse error:", error);
    return { text: "" };
  }
}

// ============================================================================
// Excel Parsing
// ============================================================================

export function parseExcel(buffer: Buffer): { text: string; sheets: Record<string, unknown[][]> } {
  try {
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheets: Record<string, unknown[][]> = {};
    let fullText = "";

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
      sheets[sheetName] = data;

      // Convert to text for analysis
      for (const row of data) {
        const cells = (row as unknown[]).filter(c => c !== "").map(String);
        if (cells.length > 0) {
          fullText += cells.join(" | ") + "\n";
        }
      }
    }

    return { text: fullText, sheets };
  } catch (error) {
    console.error("[Parser] Excel parse error:", error);
    return { text: "", sheets: {} };
  }
}

// ============================================================================
// ZIP Parsing (using adm-zip)
// ============================================================================

export async function parseZip(buffer: Buffer): Promise<ParsedDocument[]> {
  const results: ParsedDocument[] = [];

  try {
    const zip = new AdmZip(buffer);
    const entries = zip.getEntries();

    for (const entry of entries) {
      if (entry.isDirectory) continue;
      const filename = path.basename(entry.entryName);
      if (filename.startsWith(".")) continue;

      const ext = getFileExtension(filename);
      const supportedFormats = ["pdf", "xlsx", "xls", "docx", "doc", "txt"];
      if (!supportedFormats.includes(ext)) continue;

      const fileBuffer = entry.getData();
      const format = getFormatFromExtension(ext);
      let text = "";
      let sheets: Record<string, unknown[][]> | undefined;

      try {
        if (format === "pdf") {
          const result = await parsePDF(fileBuffer);
          text = result.text;
        } else if (format === "docx" || format === "doc") {
          const result = await parseDOCX(fileBuffer);
          text = result.text;
        } else if (format === "xlsx" || format === "xls") {
          const result = parseExcel(fileBuffer);
          text = result.text;
          sheets = result.sheets;
        } else {
          text = fileBuffer.toString("utf-8");
        }
      } catch (e) {
        console.error(`[Parser] Error parsing ${entry.entryName}:`, e);
      }

      const docType = identifyDocumentType(text, filename);

      results.push({
        filename,
        type: docType,
        format,
        text,
        sheets,
        size: fileBuffer.length,
        extractedAt: new Date().toISOString(),
      });
    }
  } catch (e) {
    console.error("[Parser] ZIP error:", e);
  }

  return results;
}

// ============================================================================
// Generic File Parser (dispatches to the right parser)
// ============================================================================

export async function parseFile(
  buffer: Buffer,
  filename: string,
  originalSize?: number
): Promise<ParsedDocument> {
  const ext = getFileExtension(filename);
  const format = getFormatFromExtension(ext);

  let text = "";
  let sheets: Record<string, unknown[][]> | undefined;

  if (format === "pdf") {
    const result = await parsePDF(buffer);
    text = result.text;
  } else if (format === "docx" || format === "doc") {
    const result = await parseDOCX(buffer);
    text = result.text;
  } else if (format === "xlsx" || format === "xls") {
    const result = parseExcel(buffer);
    text = result.text;
    sheets = result.sheets;
  } else if (format === "txt") {
    text = buffer.toString("utf-8");
  }

  const docType = identifyDocumentType(text, filename);

  return {
    filename,
    type: docType,
    format,
    text,
    sheets,
    size: originalSize || buffer.length,
    extractedAt: new Date().toISOString(),
  };
}

// ============================================================================
// Excel helpers for pricing data
// ============================================================================

export function extractBPUFromSheet(data: unknown[][]): BPUItem[] {
  const items: BPUItem[] = [];
  if (!data || data.length === 0) return items;

  for (let i = 1; i < data.length; i++) {
    const row = data[i] as string[];
    if (!row || row.length < 3) continue;

    const article = String(row[0] || "").trim();
    const designation = String(row[1] || "").trim();
    const unit = String(row[2] || "").trim();
    const unitPrice = parseFloat(String(row[3] || "0").replace(",", "."));

    if (article && designation) {
      items.push({
        article,
        designation,
        unit,
        unitPrice: isNaN(unitPrice) ? null : unitPrice,
      });
    }
  }

  return items;
}

export function extractDPGFFromSheet(data: unknown[][]): DPGFItem[] {
  const items: DPGFItem[] = [];
  if (!data || data.length === 0) return items;

  for (let i = 1; i < data.length; i++) {
    const row = data[i] as string[];
    if (!row || row.length < 3) continue;

    const article = String(row[0] || "").trim();
    const designation = String(row[1] || "").trim();
    const unit = String(row[2] || "").trim();
    const quantity = parseFloat(String(row[3] || "0").replace(",", "."));
    const unitPrice = parseFloat(String(row[4] || "0").replace(",", "."));
    const total = parseFloat(String(row[5] || "0").replace(",", "."));

    if (article && designation) {
      items.push({
        article,
        designation,
        unit,
        quantity: isNaN(quantity) ? null : quantity,
        unitPrice: isNaN(unitPrice) ? null : unitPrice,
        total: isNaN(total) ? null : total,
      });
    }
  }

  return items;
}

// ============================================================================
// Upload directory management
// ============================================================================

export function saveUploadFile(buffer: Buffer, filename: string): string {
  const filePath = path.join(UPLOAD_DIR, `${Date.now()}-${filename}`);
  fs.writeFileSync(filePath, buffer);
  return filePath;
}

export function getUploadDir(): string {
  return UPLOAD_DIR;
}

export function cleanupUploadDir(): void {
  if (fs.existsSync(UPLOAD_DIR)) {
    const files = fs.readdirSync(UPLOAD_DIR);
    for (const file of files) {
      fs.unlinkSync(path.join(UPLOAD_DIR, file));
    }
  }
}
