import { create } from "zustand";

export type TabValue = "analyze" | "history";

export interface AgentStep {
  id: string;
  name: string;
  description: string;
  status: "pending" | "running" | "completed" | "error";
  output?: string;
}

export interface AnalysisResult {
  analysis_id: string;
  status: "pending" | "running" | "completed" | "error";
  rfp_extraction: string;
  technical_assessment: string;
  financial_assessment: string;
  legal_assessment: string;
  debate_history: string;
  optimization_plan: string;
  final_proposal: string;
  agent_log: Array<{ agent: string; timestamp: string }>;
  created_at: string;
  completed_at?: string;
  current_agent?: string;
  progress?: number;
  error?: string;
}

interface AppState {
  activeTab: TabValue;
  setActiveTab: (tab: TabValue) => void;

  // Analysis state
  isAnalyzing: boolean;
  rfpText: string;
  setRfpText: (text: string) => void;
  companyInfo: string;
  setCompanyInfo: (info: string) => void;

  // Agent pipeline
  agentSteps: AgentStep[];
  setAgentSteps: (steps: AgentStep[]) => void;
  updateAgentStep: (id: string, update: Partial<AgentStep>) => void;

  // Results
  currentAnalysis: AnalysisResult | null;
  setCurrentAnalysis: (analysis: AnalysisResult | null) => void;

  // History
  analysisHistory: AnalysisResult[];
  addToHistory: (analysis: AnalysisResult) => void;
}

export const useAppStore = create<AppState>((set) => ({
  activeTab: "analyze",
  setActiveTab: (tab) => set({ activeTab: tab }),

  isAnalyzing: false,
  rfpText: "",
  setRfpText: (text) => set({ rfpText: text }),
  companyInfo: "",
  setCompanyInfo: (info) => set({ companyInfo: info }),

  agentSteps: [
    { id: "extract", name: "RFP Extractor", description: "Parsing RFP document and extracting requirements", status: "pending" },
    { id: "technical", name: "Technical Analyst", description: "Evaluating technical feasibility and gaps", status: "pending" },
    { id: "financial", name: "Financial Analyst", description: "Estimating costs and pricing strategy", status: "pending" },
    { id: "legal", name: "Legal Analyst", description: "Reviewing compliance and contractual terms", status: "pending" },
    { id: "proponent", name: "Proponent", description: "Building the case to submit a proposal", status: "pending" },
    { id: "critic", name: "Critic", description: "Challenging the proposal with risk arguments", status: "pending" },
    { id: "committee", name: "Bid Committee", description: "Making the final go/no-go decision", status: "pending" },
    { id: "writer", name: "Proposal Writer", description: "Generating the complete proposal document", status: "pending" },
  ],
  setAgentSteps: (steps) => set({ agentSteps: steps }),
  updateAgentStep: (id, update) =>
    set((state) => ({
      agentSteps: state.agentSteps.map((s) =>
        s.id === id ? { ...s, ...update } : s
      ),
    })),

  currentAnalysis: null,
  setCurrentAnalysis: (analysis) => set({ currentAnalysis: analysis }),

  analysisHistory: [],
  addToHistory: (analysis) =>
    set((state) => ({
      analysisHistory: [analysis, ...state.analysisHistory].slice(0, 50),
    })),
}));
