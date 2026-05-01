import { create } from "zustand";
import type {
  FullAnalysis,
  RFPMetadata,
  ParsedDocument,
  AnalysisStep,
  AnalysisSummary,
} from "./types";

interface AppStore {
  // View state
  view: "home" | "analysis";
  setView: (view: "home" | "analysis") => void;

  // Scrape result
  metadata: RFPMetadata | null;
  setMetadata: (metadata: RFPMetadata | null) => void;

  // Uploaded files info
  uploadedFiles: { filename: string; path: string; documentType: string; size: number; format: string; textLength: number }[];
  setUploadedFiles: (files: AppStore["uploadedFiles"]) => void;

  // Processing
  isProcessing: boolean;
  setIsProcessing: (v: boolean) => void;
  processingMessage: string;
  setProcessingMessage: (msg: string) => void;
  steps: AnalysisStep[];
  setSteps: (steps: AnalysisStep[]) => void;
  updateStep: (id: string, update: Partial<AnalysisStep>) => void;

  // Analysis result
  analysis: FullAnalysis | null;
  setAnalysis: (analysis: FullAnalysis | null) => void;

  // Analyses history (saved in memory)
  analyses: AnalysisSummary[];
  addAnalysis: (summary: AnalysisSummary) => void;

  // Reset
  reset: () => void;
}

const defaultSteps: AnalysisStep[] = [
  { id: "scrape", name: "Extraction des données", description: "Récupération des informations du marché", status: "pending" },
  { id: "parse", name: "Analyse des documents", description: "Extraction du contenu des fichiers PDF, Excel, Word", status: "pending" },
  { id: "technical", name: "Spécifications techniques", description: "Analyse du CCTP : surfaces, fréquences, personnel", status: "pending" },
  { id: "admin", name: "Clauses administratives", description: "Analyse du CCAP : pénalités, obligations, garanties", status: "pending" },
  { id: "pricing", name: "Analyse financière", description: "Extraction des données de prix DPGF/BPU", status: "pending" },
  { id: "risks", name: "Évaluation des risques", description: "Identification et classification des risques", status: "pending" },
  { id: "recommendations", name: "Recommandations", description: "Génération des recommandations stratégiques", status: "pending" },
  { id: "report", name: "Rapport final", description: "Compilation du rapport d'analyse complet", status: "pending" },
];

export const useAppStore = create<AppStore>((set, get) => ({
  view: "home",
  setView: (view) => set({ view }),

  metadata: null,
  setMetadata: (metadata) => set({ metadata }),

  uploadedFiles: [],
  setUploadedFiles: (files) => set({ uploadedFiles: files }),

  isProcessing: false,
  setIsProcessing: (v) => set({ isProcessing: v }),
  processingMessage: "",
  setProcessingMessage: (msg) => set({ processingMessage: msg }),
  steps: [...defaultSteps],
  setSteps: (steps) => set({ steps }),
  updateStep: (id, update) =>
    set((state) => ({
      steps: state.steps.map((s) => (s.id === id ? { ...s, ...update } : s)),
    })),

  analysis: null,
  setAnalysis: (analysis) => set({ analysis }),

  analyses: [],
  addAnalysis: (summary) =>
    set((state) => ({
      analyses: [summary, ...state.analyses].slice(0, 20),
    })),

  reset: () =>
    set({
      view: "home",
      metadata: null,
      uploadedFiles: [],
      isProcessing: false,
      processingMessage: "",
      steps: [...defaultSteps],
      analysis: null,
    }),
}));
