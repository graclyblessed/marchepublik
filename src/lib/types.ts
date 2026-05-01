// ============================================================================
// MarchePublik — Type Definitions
// ============================================================================

export type DocumentType =
  | "CCTP"
  | "CCAP"
  | "DPGF"
  | "BPU"
  | "DQE"
  | "RC"
  | "AE"
  | "DUME"
  | "AVIS"
  | "ANNEXE"
  | "AUTRE";

export interface ParsedDocument {
  filename: string;
  type: DocumentType;
  format: "pdf" | "xlsx" | "xls" | "docx" | "doc" | "txt";
  text: string;
  sheets?: Record<string, unknown[][]>;
  size: number;
  extractedAt: string;
}

export interface RFPMetadata {
  reference: string;
  title: string;
  object: string;
  buyer: string;
  buyerEntity: string;
  organisme: string;
  deadline: string;
  typeAvis: string;
  procedure: string;
  duration: string;
  amountEstimate: string;
  criteria: CriterionWeight[];
  documentLinks: DocumentLink[];
  rawHtml: string;
}

export interface CriterionWeight {
  name: string;
  weight: number | null;
}

export interface DocumentLink {
  name: string;
  url: string;
  type?: DocumentType;
}

export interface TechnicalSpecs {
  surfaces: SurfaceEntry[];
  frequencies: FrequencyEntry[];
  products: ProductEntry[];
  consumables: ConsumableEntry[];
  personnel: PersonnelEntry[];
  summary: string;
}

export interface SurfaceEntry {
  local: string;
  surface: string;
  type: string;
  frequence?: string;
}

export interface FrequencyEntry {
  task: string;
  frequency: string;
  locations: string[];
}

export interface ProductEntry {
  name: string;
  category: string;
  quantity?: string;
  unit?: string;
}

export interface ConsumableEntry {
  name: string;
  quantity?: string;
  unit?: string;
  provider?: string;
}

export interface PersonnelEntry {
  role: string;
  count: number | null;
  qualification?: string;
  fullTime?: boolean;
}

export interface AdminClauses {
  penalties: PenaltyEntry[];
  priceRevision: string;
  socialClauses: string[];
  insurance: string[];
  obligations: string[];
  terminationClauses: string[];
  guarantee: string;
  summary: string;
}

export interface PenaltyEntry {
  type: string;
  description: string;
  amount?: string;
  maxAmount?: string;
}

export interface PricingData {
  dpgfItems: DPGFItem[];
  bpuItems: BPUItem[];
  totalHT: number;
  totalTTC: number;
  notes: string;
}

export interface DPGFItem {
  article: string;
  designation: string;
  unit: string;
  quantity: number | null;
  unitPrice: number | null;
  total: number | null;
}

export interface BPUItem {
  article: string;
  designation: string;
  unit: string;
  unitPrice: number | null;
}

export interface RiskEntry {
  id: string;
  category: "technique" | "financier" | "juridique" | "operationnel" | "social";
  description: string;
  probability: "faible" | "moyen" | "élevé";
  impact: "faible" | "moyen" | "élevé";
  mitigation: string;
}

export interface Recommendation {
  id: string;
  category: string;
  priority: "haute" | "moyenne" | "basse";
  title: string;
  description: string;
  action: string;
}

export interface FullAnalysis {
  id: string;
  metadata: RFPMetadata;
  documents: ParsedDocument[];
  technicalSpecs: TechnicalSpecs;
  adminClauses: AdminClauses;
  pricingData: PricingData;
  risks: RiskEntry[];
  recommendations: Recommendation[];
  budgetEstimate: BudgetEstimate;
  createdAt: string;
}

export interface BudgetEstimate {
  totalHT: number;
  tva: number;
  totalTTC: number;
  annualHT: number;
  monthlyHT: number;
  breakdown: { category: string; amount: number; percentage: number }[];
  notes: string[];
}

export interface AnalysisStep {
  id: string;
  name: string;
  description: string;
  status: "pending" | "running" | "completed" | "error";
  detail?: string;
}

export interface AppState {
  view: "home" | "analysis";
  analysisId: string | null;
  analysis: FullAnalysis | null;
  isProcessing: boolean;
  currentStep: number;
  steps: AnalysisStep[];
  analyses: AnalysisSummary[];
  error: string | null;
}

export interface AnalysisSummary {
  id: string;
  title: string;
  reference: string | null;
  buyer: string | null;
  status: string;
  createdAt: string;
}
