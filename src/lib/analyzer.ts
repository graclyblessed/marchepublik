// ============================================================================
// MarchePublik — Analysis Engine
// ============================================================================

import type {
  FullAnalysis,
  ParsedDocument,
  RFPMetadata,
  TechnicalSpecs,
  SurfaceEntry,
  FrequencyEntry,
  ProductEntry,
  ConsumableEntry,
  PersonnelEntry,
  AdminClauses,
  PenaltyEntry,
  PricingData,
  DPGFItem,
  BPUItem,
  RiskEntry,
  Recommendation,
  BudgetEstimate,
} from "./types";
import { extractBPUFromSheet, extractDPGFFromSheet } from "./parser";

// ============================================================================
// Technical Specs Analysis (CCTP)
// ============================================================================

export function analyzeTechnicalSpecs(documents: ParsedDocument[]): TechnicalSpecs {
  const cctp = documents.find((d) => d.type === "CCTP");
  const text = cctp?.text || getAllText(documents);

  return {
    surfaces: extractSurfaces(text),
    frequencies: extractFrequencies(text),
    products: extractProducts(text),
    consumables: extractConsumables(text),
    personnel: extractPersonnel(text),
    summary: generateTechnicalSummary(text),
  };
}

function getAllText(docs: ParsedDocument[]): string {
  return docs.map((d) => `=== ${d.filename} ===\n${d.text}`).join("\n\n");
}

function extractSurfaces(text: string): SurfaceEntry[] {
  const surfaces: SurfaceEntry[] = [];
  // Look for surface patterns: "XXX m²", "surface de XXX", "XXX m2"
  const surfaceRegex = /(?:surface[s]?|superficie)[\s:]+(?:de|du|des|la|le)?\s*([^,\n]+?)(\d[\d\s,.]*\s*m[²2])/gi;
  let match;

  while ((match = surfaceRegex.exec(text)) !== null) {
    const local = match[1].trim();
    const surface = match[2].trim();
    surfaces.push({
      local,
      surface,
      type: "Non spécifié",
    });
  }

  // Also look for table-like entries with m²
  const tableRegex = /([^\n|]+?)\s*\|\s*([^\n|]*\d[\d\s,.]*\s*m[²2])/gi;
  while ((match = tableRegex.exec(text)) !== null) {
    const local = match[1].trim().replace(/["']/g, "");
    const surface = match[2].trim();
    if (local.length > 0 && !surfaces.some((s) => s.surface === surface)) {
      surfaces.push({
        local,
        surface,
        type: "Non spécifié",
      });
    }
  }

  return surfaces.slice(0, 50);
}

function extractFrequencies(text: string): FrequencyEntry[] {
  const frequencies: FrequencyEntry[] = [];
  const freqKeywords = [
    "quotidien",
    "journalier",
    "hebdomadaire",
    "mensuel",
    "trimestriel",
    "annuel",
    "hebdo",
    "jour",
    "semaine",
    "mois",
    "an",
    "fois par",
    "récurant",
    "récurrent",
    "entretien",
    "nettoyage",
    "désinfection",
  ];

  // Split text into sentences/lines
  const lines = text.split(/[.\n]/).filter((l) => l.trim().length > 20);

  for (const line of lines) {
    const hasFreq = freqKeywords.some((kw) => line.toLowerCase().includes(kw));
    if (hasFreq) {
      const task = line.trim().substring(0, 200);
      const frequency = detectFrequency(line);
      frequencies.push({
        task,
        frequency,
        locations: [],
      });
    }
  }

  return frequencies.slice(0, 30);
}

function detectFrequency(text: string): string {
  const t = text.toLowerCase();
  if (t.includes("quotidien") || t.includes("journalier") || t.includes("chaque jour"))
    return "Quotidien";
  if (t.includes("hebdomadaire") || t.includes("hebdo") || t.includes("par semaine"))
    return "Hebdomadaire";
  if (t.includes("mensuel") || t.includes("par mois")) return "Mensuel";
  if (t.includes("trimestriel")) return "Trimestriel";
  if (t.includes("semestriel")) return "Semestriel";
  if (t.includes("annuel") || t.includes("par an")) return "Annuel";
  if (t.includes("ponctuel")) return "Ponctuel";
  if (/\d+ fois par/i.test(t)) return t.match(/(\d+ fois par \w+)/i)?.[0] || "Périodique";
  return "À déterminer";
}

function extractProducts(text: string): ProductEntry[] {
  const products: ProductEntry[] = [];
  const productKeywords = [
    "détergent",
    "désinfectant",
    "savon",
    "produit",
    "nettoyant",
    "lessive",
    "sac poubelle",
    "essuie",
    "chiffon",
    "serpillière",
    "balai",
    "aspirateur",
    "autolaveuse",
    "monobrosse",
  ];

  const lines = text.split(/[\n;]/).filter((l) => l.trim().length > 10);

  for (const line of lines) {
    const hasProduct = productKeywords.some((kw) => line.toLowerCase().includes(kw));
    if (hasProduct) {
      products.push({
        name: line.trim().substring(0, 150),
        category: "Nettoyage",
      });
    }
  }

  return products.slice(0, 20);
}

function extractConsumables(text: string): ConsumableEntry[] {
  const consumables: ConsumableEntry[] = [];

  // Look for consumable mentions
  const regex = /(fourniture|consommable|produit)\s*:?\s*([^,;\n]+)/gi;
  let match;
  while ((match = regex.exec(text)) !== null) {
    consumables.push({
      name: match[2].trim(),
    });
  }

  return consumables.slice(0, 15);
}

function extractPersonnel(text: string): PersonnelEntry[] {
  const personnel: PersonnelEntry[] = [];
  const roleKeywords = [
    "chef d'équipe",
    "chef dequipe",
    "agent de nettoyage",
    "agent d'entretien",
    "opérateur",
    "conducteur",
    "personnel",
    "effectif",
    "encadrement",
    "responsable",
    "technicien",
  ];

  const lines = text.split(/[\n.;]/).filter((l) => l.trim().length > 15);

  for (const line of lines) {
    const hasRole = roleKeywords.some((kw) => line.toLowerCase().includes(kw));
    if (hasRole) {
      // Try to extract count
      const countMatch = line.match(/(\d+)\s*(personne|agent|effectif|poste)/i);
      const count = countMatch ? parseInt(countMatch[1]) : null;

      personnel.push({
        role: line.trim().substring(0, 150),
        count,
      });
    }
  }

  return personnel.slice(0, 15);
}

function generateTechnicalSummary(text: string): string {
  const totalLen = text.length;
  const hasSurfaces = /m[²2]/i.test(text);
  const hasPersonnel = /personnel|effectif|agent/i.test(text);
  const hasProducts = /produit|fourniture|consommable/i.test(text);
  const hasFreq = /fréquence|quotidien|hebdomadaire|mensuel/i.test(text);

  const elements: string[] = [];
  if (hasSurfaces) elements.push("Surfaces détaillées");
  if (hasFreq) elements.push("Fréquences de nettoyage");
  if (hasProducts) elements.push("Liste de produits et consommables");
  if (hasPersonnel) elements.push("Exigences en personnel");

  return `Document analysé (${totalLen} caractères). Éléments identifiés : ${elements.join(", ") || "Aucun élément structurel clairement identifié"}.`;
}

// ============================================================================
// Admin & Financial Analysis (CCAP)
// ============================================================================

export function analyzeAdminClauses(documents: ParsedDocument[]): AdminClauses {
  const ccap = documents.find((d) => d.type === "CCAP");
  const rc = documents.find((d) => d.type === "RC");
  const text = [ccap, rc].filter(Boolean).map((d) => d!.text).join("\n\n") || getAllText(documents);

  return {
    penalties: extractPenalties(text),
    priceRevision: extractPriceRevision(text),
    socialClauses: extractSocialClauses(text),
    insurance: extractInsurance(text),
    obligations: extractObligations(text),
    terminationClauses: extractTerminationClauses(text),
    guarantee: extractGuarantee(text),
    summary: generateAdminSummary(text),
  };
}

function extractPenalties(text: string): PenaltyEntry[] {
  const penalties: PenaltyEntry[] = [];
  const penaltyKeywords = [
    "pénalité",
    "penalite",
    "sanction",
    "astreinte",
    "retard",
    "non-conformité",
    "non-conformite",
    "défaillance",
  ];

  const lines = text.split(/[\n.;]/).filter((l) => l.trim().length > 15);
  for (const line of lines) {
    const hasPenalty = penaltyKeywords.some((kw) => line.toLowerCase().includes(kw));
    if (hasPenalty) {
      // Try to extract amount
      const amountMatch = line.match(/(\d[\d\s,.]*\s*€)/i);
      const pctMatch = line.match(/(\d[\d,.]*)\s*%/);

      penalties.push({
        type: "Pénalité contractuelle",
        description: line.trim().substring(0, 200),
        amount: amountMatch?.[0],
        maxAmount: pctMatch ? `${pctMatch[1]}%` : undefined,
      });
    }
  }

  return penalties.slice(0, 15);
}

function extractPriceRevision(text: string): string {
  const revisionSection = text.match(
    /révision[\s\S]{0,500}(?:prix|coût|montant)/i
  );
  return revisionSection
    ? revisionSection[0].substring(0, 500).trim()
    : "Clause de révision des prix non identifiée explicitement.";
}

function extractSocialClauses(text: string): string[] {
  const clauses: string[] = [];
  const socialKeywords = [
    "clause sociale",
    "insertion",
    "handicap",
    "égalité",
    "diversité",
    "emploi",
    "formation",
    "apprenti",
    "travailleur",
  ];

  const lines = text.split(/[\n.;]/).filter((l) => l.trim().length > 20);
  for (const line of lines) {
    if (socialKeywords.some((kw) => line.toLowerCase().includes(kw))) {
      clauses.push(line.trim().substring(0, 200));
    }
  }

  return clauses.slice(0, 10);
}

function extractInsurance(text: string): string[] {
  const insurances: string[] = [];
  const insuranceKeywords = [
    "assurance",
    "responsabilité civile",
    "RC Pro",
    "garantie",
    "couverture",
  ];

  const lines = text.split(/[\n.;]/).filter((l) => l.trim().length > 15);
  for (const line of lines) {
    if (insuranceKeywords.some((kw) => line.toLowerCase().includes(kw))) {
      insurances.push(line.trim().substring(0, 200));
    }
  }

  return insurances.slice(0, 10);
}

function extractObligations(text: string): string[] {
  const obligations: string[] = [];
  const oblKeywords = [
    "obligation",
    "exigence",
    "doit obligatoirement",
    "le titulaire devra",
    "le soumissionnaire doit",
    "il est exigé",
    "condition impérative",
  ];

  const lines = text.split(/[\n.;]/).filter((l) => l.trim().length > 20);
  for (const line of lines) {
    if (oblKeywords.some((kw) => line.toLowerCase().includes(kw))) {
      obligations.push(line.trim().substring(0, 200));
    }
  }

  return obligations.slice(0, 15);
}

function extractTerminationClauses(text: string): string[] {
  const terminations: string[] = [];
  const termKeywords = [
    "résiliation",
    "résilier",
    "résolu",
    "fin anticipée",
    "interruption",
    "rupture",
  ];

  const lines = text.split(/[\n.;]/).filter((l) => l.trim().length > 15);
  for (const line of lines) {
    if (termKeywords.some((kw) => line.toLowerCase().includes(kw))) {
      terminations.push(line.trim().substring(0, 200));
    }
  }

  return terminations.slice(0, 10);
}

function extractGuarantee(text: string): string {
  const guaranteeSection = text.match(
    /garantie[\s\S]{0,500}/i
  );
  return guaranteeSection
    ? guaranteeSection[0].substring(0, 500).trim()
    : "Conditions de garantie non spécifiées explicitement.";
}

function generateAdminSummary(text: string): string {
  const totalLen = text.length;
  const hasPenalties = /pénalité|penalite|sanction/i.test(text);
  const hasSocial = /clause sociale|insertion|handicap/i.test(text);
  const hasInsurance = /assurance|garantie/i.test(text);
  const hasRevision = /révision.*prix|index/i.test(text);

  const elements: string[] = [];
  if (hasPenalties) elements.push("Clauses de pénalité");
  if (hasSocial) elements.push("Clauses sociales");
  if (hasInsurance) elements.push("Assurances et garanties");
  if (hasRevision) elements.push("Révision des prix");

  return `Document analysé (${totalLen} caractères). Clauses identifiées : ${elements.join(", ") || "Aucune clause spécifique clairement identifiée"}.`;
}

// ============================================================================
// Pricing Analysis (DPGF, BPU)
// ============================================================================

export function analyzePricing(documents: ParsedDocument[]): PricingData {
  const dpgfDoc = documents.find((d) => d.type === "DPGF");
  const bpuDoc = documents.find((d) => d.type === "BPU");

  let dpgfItems: DPGFItem[] = [];
  let bpuItems: BPUItem[] = [];
  let totalHT = 0;
  let totalTTC = 0;
  const notes: string[] = [];

  // Parse DPGF from Excel sheets
  if (dpgfDoc?.sheets) {
    for (const [, data] of Object.entries(dpgfDoc.sheets)) {
      dpgfItems = extractDPGFFromSheet(data as unknown[][]);
      if (dpgfItems.length > 0) break;
    }
  }

  // Parse BPU from Excel sheets
  if (bpuDoc?.sheets) {
    for (const [, data] of Object.entries(bpuDoc.sheets)) {
      bpuItems = extractBPUFromSheet(data as unknown[][]);
      if (bpuItems.length > 0) break;
    }
  }

  // Calculate totals
  if (dpgfItems.length > 0) {
    totalHT = dpgfItems.reduce((sum, item) => sum + (item.total || 0), 0);
    notes.push(`${dpgfItems.length} postes DPGF extraits`);
  }

  if (bpuItems.length > 0) {
    const bpuTotal = bpuItems.reduce((sum, item) => sum + (item.unitPrice || 0), 0);
    if (totalHT === 0) totalHT = bpuTotal;
    notes.push(`${bpuItems.length} postes BPU extraits`);
  }

  if (dpgfItems.length === 0 && bpuItems.length === 0) {
    notes.push("Aucun tableau de prix structuré trouvé dans les documents Excel.");
    // Try to extract from text
    const amounts = getAllText(documents).match(/(\d[\d\s,.]*\s*€)/g);
    if (amounts && amounts.length > 0) {
      notes.push(`${amounts.length} montants identifiés dans le texte.`);
    }
  }

  totalTTC = totalHT * 1.2; // TVA 20%

  return {
    dpgfItems,
    bpuItems,
    totalHT: Math.round(totalHT * 100) / 100,
    totalTTC: Math.round(totalTTC * 100) / 100,
    notes: notes.join(". "),
  };
}

// ============================================================================
// Risk Analysis
// ============================================================================

export function analyzeRisks(
  metadata: RFPMetadata,
  technicalSpecs: TechnicalSpecs,
  adminClauses: AdminClauses,
  pricingData: PricingData,
  documents: ParsedDocument[]
): RiskEntry[] {
  const risks: RiskEntry[] = [];
  let riskId = 1;
  const allText = getAllText(documents);

  // Technical risks
  if (technicalSpecs.surfaces.length === 0) {
    risks.push({
      id: `R${String(riskId++).padStart(3, "0")}`,
      category: "technique",
      description:
        "Les surfaces à traiter ne sont pas clairement spécifiées dans le CCTP, ce qui rend l'estimation des coûts imprécise.",
      probability: "élevé",
      impact: "élevé",
      mitigation:
        "Demander un tableau récapitulatif des surfaces lors de la phase de questions / Clarifier les surfaces lors de la visite des lieux.",
    });
  }

  if (technicalSpecs.personnel.length > 0) {
    risks.push({
      id: `R${String(riskId++).padStart(3, "0")}`,
      category: "technique",
      description:
        "Des exigences en personnel sont imposées. Le respect de ces effectifs peut impacter la rentabilité.",
      probability: "moyen",
      impact: "moyen",
      mitigation: "Vérifier la disponibilité du personnel qualifié. Inclure les coûts salariaux complets dans le budget.",
    });
  }

  // Financial risks
  if (pricingData.dpgfItems.length === 0 && pricingData.bpuItems.length === 0) {
    risks.push({
      id: `R${String(riskId++).padStart(3, "0")}`,
      category: "financier",
      description:
        "Impossible d'extraire les données de prix structurées. Le chiffrage reposera sur des estimations.",
      probability: "élevé",
      impact: "élevé",
      mitigation: "Créer un DPGF interne détaillé. Visiter les lieux pour affiner les surfaces et les quantités.",
    });
  }

  if (!metadata.amountEstimate || metadata.amountEstimate === "") {
    risks.push({
      id: `R${String(riskId++).padStart(3, "0")}`,
      category: "financier",
      description: "Le montant estimé du marché n'est pas indiqué dans l'avis.",
      probability: "moyen",
      impact: "moyen",
      mitigation: "Comparer avec des marchés similaires. Estimer à partir des surfaces et fréquences.",
    });
  }

  // Legal risks
  if (adminClauses.penalties.length > 0) {
    risks.push({
      id: `R${String(riskId++).padStart(3, "0")}`,
      category: "juridique",
      description: `${adminClauses.penalties.length} clause(s) de pénalité identifiée(s) dans le CCAP.`,
      probability: "moyen",
      impact: "moyen",
      mitigation: "Analyser chaque clause de pénalité. Intégrer une provision pour pénalités potentielles dans le budget.",
    });
  }

  if (adminClauses.socialClauses.length > 0) {
    risks.push({
      id: `R${String(riskId++).padStart(3, "0")}`,
      category: "social",
      description: `${adminClauses.socialClauses.length} clause(s) sociale(s) identifiée(s). La conformité nécessite des démarches spécifiques.`,
      probability: "moyen",
      impact: "moyen",
      mitigation: "Identifier les partenaires d'insertion. Prévoir les délais de mise en conformité.",
    });
  }

  // Operational risks
  const deadline = metadata.deadline;
  if (deadline) {
    const deadlineDate = new Date(deadline);
    const daysLeft = Math.floor(
      (deadlineDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    if (daysLeft < 30 && daysLeft > 0) {
      risks.push({
        id: `R${String(riskId++).padStart(3, "0")}`,
        category: "operationnel",
        description: `Le délai de réponse est court (${daysLeft} jours). Risque de ne pas pouvoir préparer une offre complète.`,
        probability: "élevé",
        impact: "élevé",
        mitigation: "Prioriser les documents essentiels. Mobiliser rapidement les équipes. Définir les jalons de préparation.",
      });
    }
  }

  // General risks based on text analysis
  if (/sécurité|sécuriser/i.test(allText)) {
    risks.push({
      id: `R${String(riskId++).padStart(3, "0")}`,
      category: "operationnel",
      description: "Des exigences de sécurité sont mentionnées. Le non-respect peut entraîner des sanctions.",
      probability: "moyen",
      impact: "élevé",
      mitigation: "Former le personnel aux protocoles de sécurité. Prévoir un budget pour les EPI spécifiques.",
    });
  }

  // Add at least one risk if none found
  if (risks.length === 0) {
    risks.push({
      id: "R001",
      category: "technique",
      description: "Analyse préliminaire — vérifier la conformité de tous les documents du DCE.",
      probability: "faible",
      impact: "moyen",
      mitigation: "Procéder à une lecture intégrale du DCE et des annexes.",
    });
  }

  return risks;
}

// ============================================================================
// Recommendations
// ============================================================================

export function generateRecommendations(
  metadata: RFPMetadata,
  technicalSpecs: TechnicalSpecs,
  adminClauses: AdminClauses,
  pricingData: PricingData,
  risks: RiskEntry[]
): Recommendation[] {
  const recommendations: Recommendation[] = [];
  let recId = 1;

  // Deadline recommendation
  if (metadata.deadline) {
    const deadlineDate = new Date(metadata.deadline);
    const daysLeft = Math.floor(
      (deadlineDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    if (daysLeft > 0 && daysLeft < 45) {
      recommendations.push({
        id: `REC${String(recId++).padStart(3, "0")}`,
        category: "Planification",
        priority: "haute",
        title: "Planification urgente de la réponse",
        description: `Il reste ${daysLeft} jours avant la date limite. Un planning strict est nécessaire.`,
        action: `Établir un rétroplanning jour par jour. Désigner un chef de projet dédié.`,
      });
    }
  }

  // Site visit
  recommendations.push({
    id: `REC${String(recId++).padStart(3, "0")}`,
    category: "Technique",
    priority: "haute",
    title: "Visite obligatoire des lieux",
    description:
      "La visite des locaux est essentielle pour évaluer l'état réel des surfaces et les contraintes d'accès.",
    action: "Planifier la visite dans les 48h. Préparer une grille d'inspection détaillée.",
  });

  // Technical recommendations
  if (technicalSpecs.surfaces.length > 0) {
    recommendations.push({
      id: `REC${String(recId++).padStart(3, "0")}`,
      category: "Technique",
      priority: "haute",
      title: "Valider les surfaces avec le CCTP",
      description: `${technicalSpecs.surfaces.length} surfaces identifiées. Vérifier les écarts entre le CCTP et la réalité.`,
      action: "Comparer les surfaces du CCTP avec les mesures lors de la visite.",
    });
  }

  // Personnel
  if (technicalSpecs.personnel.length > 0) {
    recommendations.push({
      id: `REC${String(recId++).padStart(3, "0")}`,
      category: "Ressources humaines",
      priority: "moyenne",
      title: "Anticiper les besoins en personnel",
      description: `${technicalSpecs.personnel.length} postes identifiés dans les exigences.`,
      action: "Vérifier la disponibilité. Prévoir un plan de recrutement en cas de besoin.",
    });
  }

  // Financial recommendations
  if (pricingData.totalHT > 0) {
    recommendations.push({
      id: `REC${String(recId++).padStart(3, "0")}`,
      category: "Financier",
      priority: "haute",
      title: "Chiffrage détaillé du marché",
      description: `Montant HT estimé : ${pricingData.totalHT.toLocaleString("fr-FR")} € TTC : ${pricingData.totalTTC.toLocaleString("fr-FR")} €`,
      action: "Affiner le chiffrage avec les coûts salariaux réels et les charges patronales.",
    });
  } else {
    recommendations.push({
      id: `REC${String(recId++).padStart(3, "0")}`,
      category: "Financier",
      priority: "haute",
      title: "Construire un DPGF interne",
      description: "Aucun tableau de prix n'a pu être extrait. Le chiffrage complet est à construire.",
      action: "Créer un DPGF article par article. S'appuyer sur les ratios du secteur.",
    });
  }

  // Risk-based recommendations
  const highRisks = risks.filter((r) => r.probability === "élevé" && r.impact === "élevé");
  if (highRisks.length > 0) {
    recommendations.push({
      id: `REC${String(recId++).padStart(3, "0")}`,
      category: "Gestion des risques",
      priority: "haute",
      title: `Traitement des ${highRisks.length} risque(s) critiques`,
      description: "Des risques critiques ont été identifiés et doivent être traités en priorité.",
      action: highRisks.map((r) => r.mitigation).join(" | "),
    });
  }

  // Social clauses
  if (adminClauses.socialClauses.length > 0) {
    recommendations.push({
      id: `REC${String(recId++).padStart(3, "0")}`,
      category: "Conformité",
      priority: "moyenne",
      title: "Mise en conformité des clauses sociales",
      description: `${adminClauses.socialClauses.length} clause(s) sociale(s) à respecter.`,
      action: "Contacter les structures d'insertion partenaires. Préparer les justificatifs.",
    });
  }

  // Insurance
  if (adminClauses.insurance.length > 0) {
    recommendations.push({
      id: `REC${String(recId++).padStart(3, "0")}`,
      category: "Assurance",
      priority: "moyenne",
      title: "Vérifier la couverture d'assurance",
      description: `${adminClauses.insurance.length} exigence(s) d'assurance identifiée(s).`,
      action: "Vérifier les montants de garantie auprès de votre courtier. Souscrire si nécessaire.",
    });
  }

  // General strategy
  recommendations.push({
    id: `REC${String(recId++).padStart(3, "0")}`,
    category: "Stratégie",
    priority: "haute",
    title: "Préparer le mémoire technique",
    description:
      "Le mémoire technique est la pièce maîtresse de l'offre. Il doit répondre point par point au CCTP.",
    action: "Utiliser la grille de notation des critères pour structurer le mémoire.",
  });

  return recommendations;
}

// ============================================================================
// Budget Estimation
// ============================================================================

export function estimateBudget(
  pricingData: PricingData,
  metadata: RFPMetadata,
  documents: ParsedDocument[]
): BudgetEstimate {
  const totalHT = pricingData.totalHT;
  const tva = 0.2;
  const totalTTC = totalHT * (1 + tva);

  // Try to determine duration
  let durationYears = 1;
  const durationText = metadata.duration || getAllText(documents);
  const yearMatch = durationText.match(/(\d+)\s*an/i);
  if (yearMatch) {
    durationYears = parseInt(yearMatch[1]);
  }
  const monthMatch = durationText.match(/(\d+)\s*mois/i);
  if (monthMatch) {
    durationYears = parseInt(monthMatch[1]) / 12;
  }

  const annualHT = totalHT > 0 ? totalHT / durationYears : 0;
  const monthlyHT = annualHT / 12;

  const breakdown = [
    { category: "Personnel", amount: totalHT * 0.55, percentage: 55 },
    { category: "Produits & consommables", amount: totalHT * 0.15, percentage: 15 },
    { category: "Matériel", amount: totalHT * 0.10, percentage: 10 },
    { category: "Frais généraux", amount: totalHT * 0.10, percentage: 10 },
    { category: "Marge", amount: totalHT * 0.10, percentage: 10 },
  ];

  const notes: string[] = [];

  if (totalHT === 0) {
    notes.push(
      "Aucun montant extrait des documents. Les estimations ci-dessous sont indicatives."
    );
    // Provide an indicative budget
    breakdown.forEach((b) => {
      b.amount = 0;
    });
  }

  if (metadata.amountEstimate) {
    notes.push(
      `Montant estimé par l'acheteur : ${metadata.amountEstimate}`
    );
  }

  notes.push(
    `Durée du marché : ${durationYears < 1 ? `${Math.round(durationYears * 12)} mois` : `${durationYears} an(s)`}`
  );

  return {
    totalHT: Math.round(totalHT * 100) / 100,
    tva,
    totalTTC: Math.round(totalTTC * 100) / 100,
    annualHT: Math.round(annualHT * 100) / 100,
    monthlyHT: Math.round(monthlyHT * 100) / 100,
    breakdown: breakdown.map((b) => ({
      ...b,
      amount: Math.round(b.amount * 100) / 100,
    })),
    notes,
  };
}

// ============================================================================
// Full Analysis Orchestrator
// ============================================================================

export function runFullAnalysis(
  metadata: RFPMetadata,
  documents: ParsedDocument[]
): Omit<FullAnalysis, "id" | "createdAt"> {
  const technicalSpecs = analyzeTechnicalSpecs(documents);
  const adminClauses = analyzeAdminClauses(documents);
  const pricingData = analyzePricing(documents);
  const risks = analyzeRisks(metadata, technicalSpecs, adminClauses, pricingData, documents);
  const recommendations = generateRecommendations(
    metadata,
    technicalSpecs,
    adminClauses,
    pricingData,
    risks
  );
  const budgetEstimate = estimateBudget(pricingData, metadata, documents);

  return {
    metadata,
    documents,
    technicalSpecs,
    adminClauses,
    pricingData,
    risks,
    recommendations,
    budgetEstimate,
  };
}
