"use client";

import React, { useState, useCallback, useRef } from "react";
import {
  FileText,
  Send,
  History,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  ChevronRight,
  Copy,
  Check,
  Sparkles,
  FileUp,
  Building2,
  ArrowLeft,
  ArrowRight,
  Globe,
  Scale,
  DollarSign,
  Gavel,
  MessageSquare,
  Users,
  PenTool,
  Shield,
  Download,
} from "lucide-react";
import { useAppStore, type AnalysisResult, type AgentStep } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import ReactMarkdown from "react-markdown";

// ---------------------------------------------------------------------------
// Icon map for agents
// ---------------------------------------------------------------------------
const AGENT_ICONS: Record<string, React.ReactNode> = {
  extract: <FileText className="h-4 w-4" />,
  technical: <Globe className="h-4 w-4" />,
  financial: <DollarSign className="h-4 w-4" />,
  legal: <Scale className="h-4 w-4" />,
  proponent: <MessageSquare className="h-4 w-4" />,
  critic: <AlertTriangle className="h-4 w-4" />,
  committee: <Users className="h-4 w-4" />,
  writer: <PenTool className="h-4 w-4" />,
};

// ---------------------------------------------------------------------------
// Copy button component
// ---------------------------------------------------------------------------
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [text]);
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleCopy}>
            {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{copied ? "Copied!" : "Copy"}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// ---------------------------------------------------------------------------
// Agent Pipeline Visualization
// ---------------------------------------------------------------------------
function AgentPipeline({ steps }: { steps: AgentStep[] }) {
  return (
    <div className="space-y-2">
      {steps.map((step, i) => (
        <div
          key={step.id}
          className={`flex items-center gap-3 rounded-lg border p-3 transition-all ${
            step.status === "running"
              ? "border-primary/50 bg-primary/5 shadow-sm"
              : step.status === "completed"
                ? "border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950/20"
                : step.status === "error"
                  ? "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/20"
                  : "border-muted"
          }`}
        >
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
              step.status === "running"
                ? "bg-primary text-primary-foreground animate-pulse"
                : step.status === "completed"
                  ? "bg-green-500 text-white"
                  : step.status === "error"
                    ? "bg-red-500 text-white"
                    : "bg-muted text-muted-foreground"
            }`}
          >
            {step.status === "running" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : step.status === "completed" ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : step.status === "error" ? (
              <XCircle className="h-4 w-4" />
            ) : (
              AGENT_ICONS[step.id] || <span className="text-xs font-medium">{i + 1}</span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-tight">{step.name}</p>
            <p className="text-xs text-muted-foreground truncate">{step.description}</p>
          </div>
          <Badge
            variant={
              step.status === "running"
                ? "default"
                : step.status === "completed"
                  ? "default"
                  : step.status === "error"
                    ? "destructive"
                    : "secondary"
            }
            className="shrink-0"
          >
            {step.status === "running" ? "Running..." : step.status.charAt(0).toUpperCase() + step.status.slice(1)}
          </Badge>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Markdown content viewer
// ---------------------------------------------------------------------------
function MarkdownViewer({ title, content, icon }: { title: string; content: string; icon?: React.ReactNode }) {
  if (!content) return null;
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          {icon}
          <CardTitle className="text-base">{title}</CardTitle>
          <div className="ml-auto">
            <CopyButton text={content} />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="max-h-[500px]">
          <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:text-foreground prose-p:text-muted-foreground prose-strong:text-foreground">
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// History card
// ---------------------------------------------------------------------------
function HistoryCard({ analysis, onSelect }: { analysis: AnalysisResult; onSelect: () => void }) {
  return (
    <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={onSelect}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-mono">{analysis.analysis_id}</span>
          </div>
          <Badge variant={analysis.status === "completed" ? "default" : "secondary"}>
            {analysis.status}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Created: {new Date(analysis.created_at).toLocaleString()}
          {analysis.completed_at && ` · Completed: ${new Date(analysis.completed_at).toLocaleString()}`}
        </p>
        {analysis.optimization_plan && (
          <p className="text-xs text-muted-foreground mt-1 truncate">
            {analysis.optimization_plan.substring(0, 120)}...
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------
export default function HomePage() {
  const {
    activeTab,
    setActiveTab,
    rfpText,
    setRfpText,
    companyInfo,
    setCompanyInfo,
    agentSteps,
    updateAgentStep,
    currentAnalysis,
    setCurrentAnalysis,
    analysisHistory,
    addToHistory,
  } = useAppStore();

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const abortRef = useRef(false);

  const handleAnalyze = useCallback(async () => {
    if (!rfpText.trim() || rfpText.length < 100) {
      setError("Please provide at least 100 characters of RFP text.");
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setProgress(0);
    abortRef.current = false;

    // Reset agent steps
    const stepIds = ["extract", "technical", "financial", "legal", "proponent", "critic", "committee", "writer"];
    for (const id of stepIds) {
      updateAgentStep(id, { status: "pending", output: undefined });
    }

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rfp_text: rfpText, company_info: companyInfo }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Analysis failed");
      }

      const data = await response.json();
      const results = data.results;

      // Mark all agents as completed
      for (const id of stepIds) {
        updateAgentStep(id, { status: "completed", output: results[`${id === "extract" ? "rfp_extraction" : id === "committee" ? "optimization_plan" : `${id}_assessment`}`] || "" });
        setProgress(Math.round(((stepIds.indexOf(id) + 1) / stepIds.length) * 100));
        // Small delay for visual effect
        await new Promise((r) => setTimeout(r, 200));
      }

      const analysis: AnalysisResult = {
        analysis_id: data.analysis_id,
        status: "completed",
        rfp_extraction: results.rfp_extraction,
        technical_assessment: results.technical_assessment,
        financial_assessment: results.financial_assessment,
        legal_assessment: results.legal_assessment,
        debate_history: results.debate_history,
        optimization_plan: results.optimization_plan,
        final_proposal: results.final_proposal,
        agent_log: stepIds.map((id, i) => ({ agent: id, timestamp: new Date().toISOString() })),
        created_at: data.created_at,
        completed_at: data.completed_at,
      };

      setCurrentAnalysis(analysis);
      addToHistory(analysis);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setIsAnalyzing(false);
    }
  }, [rfpText, companyInfo, updateAgentStep, setCurrentAnalysis, addToHistory]);

  const handleExportProposal = useCallback(() => {
    if (!currentAnalysis?.final_proposal) return;
    const blob = new Blob([currentAnalysis.final_proposal], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `proposal-${currentAnalysis.analysis_id}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }, [currentAnalysis]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-14 items-center px-4 md:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <FileText className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-sm font-semibold leading-none">MarchePublik</h1>
              <p className="text-[10px] text-muted-foreground leading-none mt-0.5">
                Multi-Agent RFP Analysis
              </p>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <Tabs
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as "analyze" | "history")}
            >
              <TabsList className="h-8">
                <TabsTrigger value="analyze" className="text-xs px-3 h-7 gap-1.5">
                  <Sparkles className="h-3 w-3" />
                  Analyze
                </TabsTrigger>
                <TabsTrigger value="history" className="text-xs px-3 h-7 gap-1.5">
                  <History className="h-3 w-3" />
                  History ({analysisHistory.length})
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 container mx-auto px-4 md:px-6 py-6">
        {/* ==================== ANALYZE TAB ==================== */}
        {activeTab === "analyze" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Input + Pipeline */}
            <div className="lg:col-span-5 space-y-6">
              {/* RFP Input */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <FileUp className="h-4 w-4 text-primary" />
                    <CardTitle className="text-base">RFP Document</CardTitle>
                  </div>
                  <CardDescription>
                    Paste the RFP / appel d&apos;offre text below. You can copy from a PDF, DOCX, or web page.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Textarea
                    placeholder={`Paste the RFP document text here...\n\nExample: "OBJET DU MARCHE : Le present marche a pour objet la realisation de travaux de renovation de la voirie urbaine dans la commune de..."\n\nMinimum 100 characters required.`}
                    className="min-h-[200px] text-sm font-mono"
                    value={rfpText}
                    onChange={(e) => setRfpText(e.target.value)}
                    disabled={isAnalyzing}
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {rfpText.length} characters {rfpText.length < 100 && "(min: 100)"}
                    </span>
                    {rfpText.length > 0 && (
                      <Button variant="ghost" size="sm" className="text-xs" onClick={() => setRfpText("")}>
                        Clear
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Company Info (Optional) */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-primary" />
                    <CardTitle className="text-base">Company Profile (Optional)</CardTitle>
                  </div>
                  <CardDescription>
                    Add your company information for a more tailored proposal.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Textarea
                    placeholder="e.g. Company: ABC Construction SARL | Employees: 45 | Specialties: Road construction, civil engineering | Key certifications: ISO 9001, ISO 14001 | Revenue: 5M EUR/year | Notable clients: City of Paris, Region IDF"
                    className="min-h-[80px] text-sm"
                    value={companyInfo}
                    onChange={(e) => setCompanyInfo(e.target.value)}
                    disabled={isAnalyzing}
                  />
                </CardContent>
              </Card>

              {/* Analyze Button */}
              <Button
                className="w-full gap-2"
                size="lg"
                onClick={handleAnalyze}
                disabled={isAnalyzing || rfpText.length < 100}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing RFP...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Analyze RFP
                  </>
                )}
              </Button>

              {error && (
                <Card className="border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/20">
                  <CardContent className="p-4 flex items-start gap-2">
                    <XCircle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
                    <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                  </CardContent>
                </Card>
              )}

              {/* Agent Pipeline */}
              {isAnalyzing && (
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-primary" />
                        <CardTitle className="text-base">Agent Pipeline</CardTitle>
                      </div>
                      <span className="text-xs text-muted-foreground">{progress}%</span>
                    </div>
                    <Progress value={progress} className="h-1.5" />
                  </CardHeader>
                  <CardContent>
                    <AgentPipeline steps={agentSteps} />
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right Column: Results */}
            <div className="lg:col-span-7 space-y-4">
              {!currentAnalysis && !isAnalyzing && (
                <Card className="border-dashed">
                  <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                    <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
                      <Sparkles className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-medium mb-2">Ready to Analyze</h3>
                    <p className="text-sm text-muted-foreground max-w-sm">
                      Paste your RFP text on the left and click &quot;Analyze RFP&quot; to start the
                      multi-agent analysis pipeline. The system will extract requirements, evaluate
                      feasibility, debate the opportunity, and generate a proposal.
                    </p>
                    <div className="flex flex-wrap justify-center gap-2 mt-6">
                      {["RFP Extractor", "Technical Analyst", "Financial Analyst", "Legal Analyst", "Debate", "Proposal Writer"].map((name) => (
                        <Badge key={name} variant="secondary" className="text-xs">
                          {name}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {isAnalyzing && (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                    <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                    <h3 className="text-lg font-medium mb-1">Running Multi-Agent Analysis</h3>
                    <p className="text-sm text-muted-foreground">
                      8 specialised agents are analyzing your RFP. This typically takes 1-3 minutes.
                    </p>
                    <Progress value={progress} className="w-48 h-2 mt-4" />
                  </CardContent>
                </Card>
              )}

              {currentAnalysis && !isAnalyzing && (
                <>
                  {/* Quick Actions */}
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" className="gap-1.5" onClick={handleExportProposal}>
                      <Download className="h-3.5 w-3.5" />
                      Export Proposal
                    </Button>
                    <Badge variant="outline" className="ml-auto text-xs">
                      <Clock className="h-3 w-3 mr-1" />
                      {new Date(currentAnalysis.completed_at || "").toLocaleString()}
                    </Badge>
                  </div>

                  {/* Results Tabs */}
                  <Tabs defaultValue="proposal">
                    <TabsList className="w-full grid grid-cols-4">
                      <TabsTrigger value="proposal" className="text-xs">Proposal</TabsTrigger>
                      <TabsTrigger value="analysis" className="text-xs">Analysis</TabsTrigger>
                      <TabsTrigger value="debate" className="text-xs">Debate</TabsTrigger>
                      <TabsTrigger value="pipeline" className="text-xs">Pipeline</TabsTrigger>
                    </TabsList>

                    <TabsContent value="proposal" className="space-y-4 mt-4">
                      <MarkdownViewer
                        title="Final Proposal"
                        content={currentAnalysis.final_proposal}
                        icon={<PenTool className="h-4 w-4 text-primary" />}
                      />
                    </TabsContent>

                    <TabsContent value="analysis" className="space-y-4 mt-4">
                      <MarkdownViewer
                        title="RFP Extraction"
                        content={currentAnalysis.rfp_extraction}
                        icon={<FileText className="h-4 w-4 text-primary" />}
                      />
                      <MarkdownViewer
                        title="Technical Assessment"
                        content={currentAnalysis.technical_assessment}
                        icon={<Globe className="h-4 w-4 text-green-600" />}
                      />
                      <MarkdownViewer
                        title="Financial Assessment"
                        content={currentAnalysis.financial_assessment}
                        icon={<DollarSign className="h-4 w-4 text-amber-600" />}
                      />
                      <MarkdownViewer
                        title="Legal Assessment"
                        content={currentAnalysis.legal_assessment}
                        icon={<Scale className="h-4 w-4 text-red-600" />}
                      />
                    </TabsContent>

                    <TabsContent value="debate" className="space-y-4 mt-4">
                      <MarkdownViewer
                        title="Bid Committee Decision"
                        content={currentAnalysis.optimization_plan}
                        icon={<Gavel className="h-4 w-4 text-primary" />}
                      />
                      <MarkdownViewer
                        title="Proponent vs Critic Debate"
                        content={currentAnalysis.debate_history}
                        icon={<MessageSquare className="h-4 w-4 text-primary" />}
                      />
                    </TabsContent>

                    <TabsContent value="pipeline" className="mt-4">
                      <Card>
                        <CardHeader className="pb-3">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4 text-primary" />
                            <CardTitle className="text-base">Agent Pipeline</CardTitle>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <AgentPipeline
                            steps={agentSteps.map((s) => ({
                              ...s,
                              status: "completed",
                            }))}
                          />
                        </CardContent>
                      </Card>
                    </TabsContent>
                  </Tabs>
                </>
              )}
            </div>
          </div>
        )}

        {/* ==================== HISTORY TAB ==================== */}
        {activeTab === "history" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div>
              <h2 className="text-xl font-semibold">Analysis History</h2>
              <p className="text-sm text-muted-foreground">
                {analysisHistory.length} analysis{analysisHistory.length !== 1 ? "es" : ""} recorded
              </p>
            </div>

            {analysisHistory.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                  <History className="h-10 w-10 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-1">No History Yet</h3>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    Your completed analyses will appear here. Go to the Analyze tab to start your first RFP analysis.
                  </p>
                  <Button
                    variant="outline"
                    className="mt-4 gap-1.5"
                    onClick={() => setActiveTab("analyze")}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Go to Analyze
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {analysisHistory.map((a) => (
                  <HistoryCard
                    key={a.analysis_id}
                    analysis={a}
                    onSelect={() => {
                      setCurrentAnalysis(a);
                      setActiveTab("analyze");
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t py-4 mt-auto">
        <div className="container mx-auto px-4 md:px-6 flex items-center justify-between text-xs text-muted-foreground">
          <p>
            MarchePublik — Multi-Agent LLM Framework for RFP Analysis
          </p>
          <p>
            Powered by LangGraph + LLM Agents
          </p>
        </div>
      </footer>
    </div>
  );
}
