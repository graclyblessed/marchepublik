import { NextRequest, NextResponse } from "next/server";
import { readFile, readdir } from "fs/promises";
import path from "path";
import { parseFile, parseZip, getUploadDir, identifyDocumentType } from "@/lib/parser";
import { runFullAnalysis } from "@/lib/analyzer";
import type { RFPMetadata, ParsedDocument, FullAnalysis } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { filePaths, metadata: inputMetadata } = body as {
      filePaths?: string[];
      metadata?: RFPMetadata;
    };

    if (!filePaths || filePaths.length === 0) {
      return NextResponse.json(
        { error: "Aucun fichier à analyser" },
        { status: 400 }
      );
    }

    // Parse all documents
    const documents: ParsedDocument[] = [];

    for (const filePath of filePaths) {
      try {
        const buffer = await readFile(filePath);
        const ext = path.extname(filePath).toLowerCase();
        const filename = path.basename(filePath);

        if (ext === ".zip") {
          const zipDocs = await parseZip(buffer);
          documents.push(...zipDocs);
        } else {
          const parsed = await parseFile(buffer, filename, buffer.length);
          documents.push(parsed);
        }
      } catch (err) {
        console.error(`[API/analyze] Error parsing ${filePath}:`, err);
      }
    }

    // Filter out empty documents
    const validDocs = documents.filter((d) => d.text.length > 10);
    console.log(`[API/analyze] Parsed ${validDocs.length} valid documents out of ${documents.length} total`);

    // Use provided metadata or extract from documents
    const metadata = inputMetadata || extractMetadataFromDocuments(validDocs);

    // Run full analysis
    const analysisResult = runFullAnalysis(metadata, validDocs);

    const fullAnalysis: FullAnalysis = {
      id: `analysis-${Date.now()}`,
      ...analysisResult,
      createdAt: new Date().toISOString(),
    };

    return NextResponse.json({
      success: true,
      analysis: fullAnalysis,
      stats: {
        totalDocuments: documents.length,
        validDocuments: validDocs.length,
        documentTypes: [...new Set(validDocs.map((d) => d.type))],
        totalTextLength: validDocs.reduce((sum, d) => sum + d.text.length, 0),
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[API/analyze] Error:", msg);
    return NextResponse.json(
      { error: `Erreur lors de l'analyse : ${msg}` },
      { status: 500 }
    );
  }
}

// Also support direct upload + analyze
export async function PUT(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll("files") as File[];
    const metadataStr = formData.get("metadata") as string | null;
    const metadata = metadataStr ? JSON.parse(metadataStr) : null;

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: "Aucun fichier fourni" },
        { status: 400 }
      );
    }

    // Parse all files
    const documents: ParsedDocument[] = [];

    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const filename = file.name;
      const ext = path.extname(filename).toLowerCase();

      if (ext === ".zip") {
        const zipDocs = await parseZip(buffer);
        documents.push(...zipDocs);
      } else {
        const parsed = await parseFile(buffer, filename, file.size);
        documents.push(parsed);
      }
    }

    const validDocs = documents.filter((d) => d.text.length > 10);

    const analysisMetadata = metadata || extractMetadataFromDocuments(validDocs);
    const analysisResult = runFullAnalysis(analysisMetadata, validDocs);

    const fullAnalysis: FullAnalysis = {
      id: `analysis-${Date.now()}`,
      ...analysisResult,
      createdAt: new Date().toISOString(),
    };

    return NextResponse.json({
      success: true,
      analysis: fullAnalysis,
      stats: {
        totalDocuments: documents.length,
        validDocuments: validDocs.length,
        documentTypes: [...new Set(validDocs.map((d) => d.type))],
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[API/analyze] PUT Error:", msg);
    return NextResponse.json(
      { error: `Erreur lors de l'analyse : ${msg}` },
      { status: 500 }
    );
  }
}

function extractMetadataFromDocuments(docs: ParsedDocument[]): RFPMetadata {
  const allText = docs.map((d) => d.text).join("\n\n");

  // Try to extract reference
  const refMatch = allText.match(/(?:référence|ref\.?\s* marché)\s*:?\s*(\d+)/i);
  const reference = refMatch?.[1] || "";

  // Try to extract title
  const titleMatch = allText.match(/(?:intitulé|objet\s*du\s*marché|objet)\s*:?\s*([^\n]{10,100})/i);
  const title = titleMatch?.[1].trim() || docs[0]?.filename || "Document analysé";

  // Try to extract buyer
  const buyerMatch = allText.match(/(?:organisme|acheteur|pouvoir\s*adjudicateur)\s*:?\s*([^\n]{5,100})/i);
  const buyer = buyerMatch?.[1].trim() || "";

  return {
    reference,
    title,
    object: title,
    buyer,
    buyerEntity: "",
    organisme: buyer,
    deadline: "",
    typeAvis: "",
    procedure: "",
    duration: "",
    amountEstimate: "",
    criteria: [],
    documentLinks: [],
    rawHtml: "",
  };
}
