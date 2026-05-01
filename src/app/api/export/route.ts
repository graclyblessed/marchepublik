import { NextRequest, NextResponse } from "next/server";
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle, Table, TableRow, TableCell, WidthType, ShadingType } from "docx";
import type { FullAnalysis } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const { analysis } = await request.json() as { analysis: FullAnalysis };

    if (!analysis) {
      return NextResponse.json(
        { error: "Analyse non trouvée" },
        { status: 400 }
      );
    }

    const doc = generateAnalysisDoc(analysis);
    const buffer = await Packer.toBuffer(doc);

    return new NextResponse(buffer, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="Analyse_${analysis.metadata.reference || analysis.id}.docx"`,
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[API/export] Error:", msg);
    return NextResponse.json(
      { error: `Erreur lors de l'export : ${msg}` },
      { status: 500 }
    );
  }
}

function generateAnalysisDoc(analysis: FullAnalysis): Document {
  const { metadata, technicalSpecs, adminClauses, pricingData, risks, recommendations, budgetEstimate } = analysis;
  const sections: Paragraph[] = [];

  // ==================== TITLE PAGE ====================
  sections.push(
    new Paragraph({
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 },
      children: [
        new TextRun({
          text: "ANALYSE DE MARCHÉ PUBLIC",
          bold: true,
          size: 48,
          font: "Calibri",
          color: "1B2A4A",
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: metadata.title || "Sans titre",
          bold: true,
          size: 36,
          font: "Calibri",
          color: "2C5F7C",
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: `Référence : ${metadata.reference || "N/A"}`,
          size: 24,
          font: "Calibri",
          color: "666666",
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: `Acheteur : ${metadata.buyer || "N/A"}`,
          size: 24,
          font: "Calibri",
          color: "666666",
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 },
      children: [
        new TextRun({
          text: `Date limite : ${metadata.deadline || "N/A"}`,
          size: 24,
          font: "Calibri",
          color: "666666",
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 600 },
      children: [
        new TextRun({
          text: `Généré le ${new Date(analysis.createdAt).toLocaleDateString("fr-FR")}`,
          size: 20,
          font: "Calibri",
          color: "999999",
          italics: true,
        }),
      ],
    })
  );

  // ==================== 1. OVERVIEW ====================
  sections.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 400, after: 200 },
      children: [
        new TextRun({
          text: "1. SYNTHÈSE DU MARCHÉ",
          bold: true,
          size: 32,
          font: "Calibri",
          color: "1B2A4A",
        }),
      ],
    })
  );

  const overviewData = [
    ["Référence", metadata.reference || "N/A"],
    ["Objet", metadata.object || metadata.title || "N/A"],
    ["Acheteur", metadata.buyer || "N/A"],
    ["Entité d'achat", metadata.buyerEntity || "N/A"],
    ["Date limite", metadata.deadline || "N/A"],
    ["Procédure", metadata.procedure || "N/A"],
    ["Durée", metadata.duration || "N/A"],
    ["Montant estimé", metadata.amountEstimate || "N/A"],
  ];

  for (const [label, value] of overviewData) {
    sections.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({ text: `${label} : `, bold: true, size: 22, font: "Calibri" }),
          new TextRun({ text: value, size: 22, font: "Calibri" }),
        ],
      })
    );
  }

  // Criteria
  if (metadata.criteria.length > 0) {
    sections.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 100 },
        children: [
          new TextRun({ text: "Critères de sélection", bold: true, size: 26, font: "Calibri", color: "2C5F7C" }),
        ],
      })
    );
    for (const c of metadata.criteria) {
      sections.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new TextRun({ text: `• ${c.name}`, size: 22, font: "Calibri" }),
            new TextRun({ text: c.weight ? ` (${c.weight}%)` : "", size: 22, font: "Calibri", color: "666666" }),
          ],
        })
      );
    }
  }

  // ==================== 2. TECHNICAL SPECS ====================
  sections.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 400, after: 200 },
      children: [
        new TextRun({ text: "2. SPÉCIFICATIONS TECHNIQUES (CCTP)", bold: true, size: 32, font: "Calibri", color: "1B2A4A" }),
      ],
    })
  );

  // Surfaces
  if (technicalSpecs.surfaces.length > 0) {
    sections.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 100 },
        children: [new TextRun({ text: "Surfaces identifiées", bold: true, size: 26, font: "Calibri", color: "2C5F7C" })],
      })
    );
    for (const s of technicalSpecs.surfaces.slice(0, 30)) {
      sections.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: `• ${s.local} — ${s.surface}`, size: 20, font: "Calibri" }),
          ],
        })
      );
    }
  }

  // Frequencies
  if (technicalSpecs.frequencies.length > 0) {
    sections.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 100 },
        children: [new TextRun({ text: "Fréquences d'intervention", bold: true, size: 26, font: "Calibri", color: "2C5F7C" })],
      })
    );
    for (const f of technicalSpecs.frequencies.slice(0, 20)) {
      sections.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: `• [${f.frequency}] ${f.task}`, size: 20, font: "Calibri" }),
          ],
        })
      );
    }
  }

  // Personnel
  if (technicalSpecs.personnel.length > 0) {
    sections.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 100 },
        children: [new TextRun({ text: "Personnel requis", bold: true, size: 26, font: "Calibri", color: "2C5F7C" })],
      })
    );
    for (const p of technicalSpecs.personnel) {
      sections.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: `• ${p.role}${p.count ? ` (${p.count})` : ""}`, size: 20, font: "Calibri" }),
          ],
        })
      );
    }
  }

  sections.push(
    new Paragraph({
      spacing: { before: 100, after: 100 },
      children: [
        new TextRun({ text: technicalSpecs.summary, size: 20, font: "Calibri", italics: true, color: "666666" }),
      ],
    })
  );

  // ==================== 3. ADMIN CLAUSES ====================
  sections.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 400, after: 200 },
      children: [
        new TextRun({ text: "3. CLAUSES ADMINISTRATIVES ET FINANCIÈRES (CCAP)", bold: true, size: 32, font: "Calibri", color: "1B2A4A" }),
      ],
    })
  );

  if (adminClauses.penalties.length > 0) {
    sections.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 100 },
        children: [new TextRun({ text: "Pénalités", bold: true, size: 26, font: "Calibri", color: "2C5F7C" })],
      })
    );
    for (const p of adminClauses.penalties.slice(0, 10)) {
      sections.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: `• ${p.description}`, size: 20, font: "Calibri" }),
            p.amount ? new TextRun({ text: ` (${p.amount})`, size: 20, font: "Calibri", color: "CC0000" }) : new TextRun({ text: "" }),
          ],
        })
      );
    }
  }

  if (adminClauses.socialClauses.length > 0) {
    sections.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 100 },
        children: [new TextRun({ text: "Clauses sociales", bold: true, size: 26, font: "Calibri", color: "2C5F7C" })],
      })
    );
    for (const s of adminClauses.socialClauses) {
      sections.push(
        new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: `• ${s}`, size: 20, font: "Calibri" })] })
      );
    }
  }

  sections.push(
    new Paragraph({
      spacing: { before: 100 },
      children: [
        new TextRun({ text: "Révision des prix : ", bold: true, size: 20, font: "Calibri" }),
        new TextRun({ text: adminClauses.priceRevision.substring(0, 300), size: 20, font: "Calibri" }),
      ],
    })
  );

  // ==================== 4. PRICING ====================
  sections.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 400, after: 200 },
      children: [
        new TextRun({ text: "4. ANALYSE FINANCIÈRE", bold: true, size: 32, font: "Calibri", color: "1B2A4A" }),
      ],
    })
  );

  if (pricingData.dpgfItems.length > 0) {
    sections.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 100 },
        children: [new TextRun({ text: "DPGF — Décomposition du Prix Global et Forfaitaire", bold: true, size: 26, font: "Calibri", color: "2C5F7C" })],
      })
    );
    for (const item of pricingData.dpgfItems.slice(0, 30)) {
      sections.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: `${item.article} — ${item.designation}`, size: 20, font: "Calibri" }),
            item.total
              ? new TextRun({ text: ` : ${item.total.toLocaleString("fr-FR")} € HT`, size: 20, font: "Calibri", color: "2C5F7C" })
              : new TextRun({ text: "", size: 20 }),
          ],
        })
      );
    }
  }

  if (pricingData.bpuItems.length > 0) {
    sections.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 100 },
        children: [new TextRun({ text: "BPU — Bordereau des Prix Unitaires", bold: true, size: 26, font: "Calibri", color: "2C5F7C" })],
      })
    );
    for (const item of pricingData.bpuItems.slice(0, 30)) {
      sections.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: `${item.article} — ${item.designation}`, size: 20, font: "Calibri" }),
            item.unitPrice
              ? new TextRun({ text: ` : ${item.unitPrice.toLocaleString("fr-FR")} €/${item.unit}`, size: 20, font: "Calibri", color: "2C5F7C" })
              : new TextRun({ text: "", size: 20 }),
          ],
        })
      );
    }
  }

  // Budget summary
  sections.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 200, after: 100 },
      children: [new TextRun({ text: "Estimation budgétaire", bold: true, size: 26, font: "Calibri", color: "2C5F7C" })],
    })
  );

  const budgetLines = [
    [`Total HT : ${budgetEstimate.totalHT.toLocaleString("fr-FR")} €`, ""],
    [`Total TTC (TVA 20%) : ${budgetEstimate.totalTTC.toLocaleString("fr-FR")} €`, ""],
    budgetEstimate.annualHT > 0 ? [`Annuel HT : ${budgetEstimate.annualHT.toLocaleString("fr-FR")} €`, ""] : [""],
    budgetEstimate.monthlyHT > 0 ? [`Mensuel HT : ${budgetEstimate.monthlyHT.toLocaleString("fr-FR")} €`, ""] : [""],
  ];

  for (const [line] of budgetLines) {
    if (line) {
      sections.push(new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: line, bold: true, size: 22, font: "Calibri" })] }));
    }
  }

  if (budgetEstimate.breakdown.length > 0) {
    for (const b of budgetEstimate.breakdown) {
      sections.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: `  ${b.category} : ${b.percentage}%`, size: 20, font: "Calibri" }),
            b.amount > 0 ? new TextRun({ text: ` → ${b.amount.toLocaleString("fr-FR")} €`, size: 20, font: "Calibri", color: "666666" }) : new TextRun({ text: "" }),
          ],
        })
      );
    }
  }

  for (const note of budgetEstimate.notes) {
    sections.push(new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: `ℹ ${note}`, size: 18, font: "Calibri", italics: true, color: "666666" })] }));
  }

  // ==================== 5. RISKS ====================
  sections.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 400, after: 200 },
      children: [new TextRun({ text: "5. MATRICE DES RISQUES", bold: true, size: 32, font: "Calibri", color: "1B2A4A" })],
    })
  );

  for (const risk of risks) {
    const probColor = risk.probability === "élevé" ? "CC0000" : risk.probability === "moyen" ? "CC6600" : "009900";
    const impactColor = risk.impact === "élevé" ? "CC0000" : risk.impact === "moyen" ? "CC6600" : "009900";

    sections.push(
      new Paragraph({
        spacing: { before: 150, after: 40 },
        children: [
          new TextRun({ text: `${risk.id} — `, bold: true, size: 22, font: "Calibri" }),
          new TextRun({ text: `[${risk.category}] `, size: 20, font: "Calibri", color: "666666" }),
        ],
      }),
      new Paragraph({
        spacing: { after: 40 },
        children: [new TextRun({ text: risk.description, size: 20, font: "Calibri" })],
      }),
      new Paragraph({
        spacing: { after: 40 },
        children: [
          new TextRun({ text: `Probabilité : `, bold: true, size: 20, font: "Calibri" }),
          new TextRun({ text: risk.probability, size: 20, font: "Calibri", color: probColor }),
          new TextRun({ text: `  |  Impact : `, bold: true, size: 20, font: "Calibri" }),
          new TextRun({ text: risk.impact, size: 20, font: "Calibri", color: impactColor }),
        ],
      }),
      new Paragraph({
        spacing: { after: 100 },
        children: [
          new TextRun({ text: "Atténuation : ", bold: true, size: 20, font: "Calibri" }),
          new TextRun({ text: risk.mitigation, size: 20, font: "Calibri" }),
        ],
      })
    );
  }

  // ==================== 6. RECOMMENDATIONS ====================
  sections.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 400, after: 200 },
      children: [new TextRun({ text: "6. RECOMMANDATIONS STRATÉGIQUES", bold: true, size: 32, font: "Calibri", color: "1B2A4A" })],
    })
  );

  const sortedRecs = [...recommendations].sort((a, b) => {
    const priorityOrder = { haute: 0, moyenne: 1, basse: 2 };
    return (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3);
  });

  for (const rec of sortedRecs) {
    const prioColor = rec.priority === "haute" ? "CC0000" : rec.priority === "moyenne" ? "CC6600" : "009900";

    sections.push(
      new Paragraph({
        spacing: { before: 150, after: 40 },
        children: [
          new TextRun({ text: `${rec.id} — `, bold: true, size: 22, font: "Calibri" }),
          new TextRun({ text: rec.title, bold: true, size: 22, font: "Calibri" }),
          new TextRun({ text: ` [${rec.priority.toUpperCase()}]`, size: 20, font: "Calibri", color: prioColor, bold: true }),
        ],
      }),
      new Paragraph({
        spacing: { after: 40 },
        children: [
          new TextRun({ text: `${rec.category} — `, size: 20, font: "Calibri", italics: true, color: "666666" }),
          new TextRun({ text: rec.description, size: 20, font: "Calibri" }),
        ],
      }),
      new Paragraph({
        spacing: { after: 100 },
        children: [
          new TextRun({ text: "Action : ", bold: true, size: 20, font: "Calibri" }),
          new TextRun({ text: rec.action, size: 20, font: "Calibri" }),
        ],
      })
    );
  }

  // ==================== FOOTER ====================
  sections.push(
    new Paragraph({
      spacing: { before: 600 },
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: "— Rapport généré par MarchePublik —",
          size: 18,
          font: "Calibri",
          color: "999999",
          italics: true,
        }),
      ],
    })
  );

  return new Document({
    creator: "MarchePublik",
    title: `Analyse Marché ${metadata.reference || analysis.id}`,
    description: metadata.title || "Analyse de marché public",
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440,
              bottom: 1440,
              left: 1440,
              right: 1440,
            },
          },
        },
        children: sections,
      },
    ],
  });
}
