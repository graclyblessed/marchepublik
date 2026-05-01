import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { parseFile, parseZip, getUploadDir } from "@/lib/parser";

const UPLOAD_DIR = getUploadDir();

export async function POST(request: NextRequest) {
  try {
    // Ensure upload directory exists
    await mkdir(UPLOAD_DIR, { recursive: true });

    const formData = await request.formData();
    const files = formData.getAll("files") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: "Aucun fichier fourni" },
        { status: 400 }
      );
    }

    const results: {
      filename: string;
      path: string;
      size: number;
      type: string;
      documentType: string;
      textLength: number;
      sheetCount?: number;
    }[] = [];

    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const ext = path.extname(file.name).toLowerCase();
      const uniqueName = `${Date.now()}-${file.name}`;
      const filePath = path.join(UPLOAD_DIR, uniqueName);

      await writeFile(filePath, buffer);

      if (ext === ".zip") {
        // Parse ZIP and extract all files
        const zipDocs = await parseZip(buffer);
        for (const doc of zipDocs) {
          results.push({
            filename: doc.filename,
            path: filePath,
            size: doc.size,
            type: doc.format,
            documentType: doc.type,
            textLength: doc.text.length,
            sheetCount: doc.sheets ? Object.keys(doc.sheets).length : undefined,
          });
        }
      } else {
        const parsed = await parseFile(buffer, file.name, file.size);
        results.push({
          filename: parsed.filename,
          path: filePath,
          size: parsed.size,
          type: parsed.format,
          documentType: parsed.type,
          textLength: parsed.text.length,
          sheetCount: parsed.sheets ? Object.keys(parsed.sheets).length : undefined,
        });
      }
    }

    return NextResponse.json({
      success: true,
      files: results,
      uploadDir: UPLOAD_DIR,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[API/upload] Error:", msg);
    return NextResponse.json(
      { error: `Erreur lors du téléchargement : ${msg}` },
      { status: 500 }
    );
  }
}
