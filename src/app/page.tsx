"use client";

import React, { useState, useCallback, useRef } from "react";
import {
  FileText,
  Upload,
  Globe,
  Search,
  Loader2,
  ArrowLeft,
  Download,
  FileSpreadsheet,
  FileCheck,
  AlertTriangle,
  CheckCircle2,
  Shield,
  Target,
  DollarSign,
  Scale,
  Lightbulb,
  BarChart3,
  Clock,
  Building2,
  ChevronRight,
  XCircle,
  Zap,
  History,
  Trash2,
  Package,
  type LucideIcon,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { FullAnalysis, AnalysisStep } from "@/lib/types";

// ============================================================================
// Helper: format currency
// ============================================================================
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(amount);
}

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

// ============================================================================
// Processing Pipeline Visualization
// ============================================================================
function PipelineSteps({ steps }: { steps: AnalysisStep[] }) {
  const completedCount = steps.filter((s) => s.status === "completed").length;
  const progress = steps.length > 0 ? (completedCount / steps.length) * 100 : 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">
          Étape {completedCount} / {steps.length}
        </span>
        <span className="text-sm font-medium text-primary">{Math.round(progress)}%</span>
      </div>
      <Progress value={progress} className="h-2" />
      <div className="space-y-2">
        {steps.map((step) => (
          <div
            key={step.id}
            className={`flex items-center gap-3 rounded-lg border p-3 transition-all ${
              step.status === "running"
                ? "border-primary/40 bg-primary/5"
                : step.status === "completed"
                  ? "border-emerald-500/20 bg-emerald-500/5"
                  : step.status === "error"
                    ? "border-red-500/20 bg-red-500/5"
                    : "border-border/50"
            }`}
          >
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                step.status === "running"
                  ? "bg-primary text-primary-foreground animate-pulse"
                  : step.status === "completed"
                    ? "bg-emerald-500 text-white"
                    : step.status === "error"
                      ? "bg-red-500 text-white"
                      : "bg-muted text-muted-foreground"
              }`}
            >
              {step.status === "running" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : step.status === "completed" ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : step.status === "error" ? (
                <XCircle className="h-3.5 w-3.5" />
              ) : (
                <span className="text-xs font-medium">{completedCount + 1}</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium leading-tight">{step.name}</p>
              <p className="text-xs text-muted-foreground truncate">{step.description}</p>
            </div>
            {step.status === "completed" && (
              <Badge variant="outline" className="text-emerald-500 border-emerald-500/30 shrink-0 text-xs">
                ✓
              </Badge>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// Overview Tab
// ============================================================================
function OverviewTab({ analysis }: { analysis: FullAnalysis }) {
  const m = analysis.metadata;

  const infoItems = [
    { label: "Référence", value: m.reference || "N/A", icon: FileText },
    { label: "Objet", value: m.object || m.title || "N/A", icon: Target },
    { label: "Acheteur", value: m.buyer || "N/A", icon: Building2 },
    { label: "Entité d'achat", value: m.buyerEntity || "N/A", icon: Building2 },
    { label: "Date limite", value: m.deadline || "N/A", icon: Clock },
    { label: "Procédure", value: m.procedure || "N/A", icon: Scale },
    { label: "Durée", value: m.duration || "N/A", icon: Clock },
    { label: "Montant estimé", value: m.amountEstimate || "N/A", icon: DollarSign },
    { label: "Type d'avis", value: m.typeAvis || "N/A", icon: FileCheck },
  ];

  return (
    <div className="space-y-6">
      {/* Key info grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {infoItems.map((item) => (
          <Card key={item.label}>
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <item.icon className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground mb-0.5">{item.label}</p>
                  <p className="text-sm font-medium break-words">{item.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Criteria */}
      {m.criteria.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Critères de Sélection</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {m.criteria.map((c, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="flex-1">
                    <p className="text-sm font-medium">{c.name}</p>
                  </div>
                  {c.weight !== null && (
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${c.weight}%` }}
                        />
                      </div>
                      <span className="text-sm font-mono text-primary w-10 text-right">{c.weight}%</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Documents analyzed */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Documents Analysés</CardTitle>
          <CardDescription>{analysis.documents.length} document(s) traité(s)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {analysis.documents.map((doc, i) => (
              <div key={i} className="flex items-center gap-2 rounded-lg border p-2.5">
                <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-medium truncate">{doc.filename}</p>
                  <div className="flex gap-1 mt-0.5">
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                      {doc.type}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                      {doc.format.toUpperCase()}
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================================
// Technical Specs Tab (CCTP)
// ============================================================================
function TechnicalTab({ analysis }: { analysis: FullAnalysis }) {
  const { technicalSpecs: t } = analysis;

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">{t.summary}</p>

      {/* Surfaces */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">Surfaces ({t.surfaces.length})</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {t.surfaces.length > 0 ? (
            <ScrollArea className="max-h-96">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Local</TableHead>
                    <TableHead>Surface</TableHead>
                    <TableHead className="hidden sm:table-cell">Type</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {t.surfaces.map((s, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium text-sm">{s.local}</TableCell>
                      <TableCell className="text-sm">{s.surface}</TableCell>
                      <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">{s.type}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          ) : (
            <p className="text-sm text-muted-foreground py-4">Aucune surface structurée identifiée dans le CCTP.</p>
          )}
        </CardContent>
      </Card>

      {/* Frequencies */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">Fréquences d&apos;Intervention ({t.frequencies.length})</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {t.frequencies.length > 0 ? (
            <ScrollArea className="max-h-96">
              <div className="space-y-2">
                {t.frequencies.map((f, i) => (
                  <div key={i} className="flex items-start gap-3 rounded-lg border p-3">
                    <Badge variant="outline" className="mt-0.5 shrink-0">{f.frequency}</Badge>
                    <p className="text-sm">{f.task}</p>
                  </div>
                ))}
              </div>
            </ScrollArea>
          ) : (
            <p className="text-sm text-muted-foreground py-4">Aucune fréquence structurée identifiée.</p>
          )}
        </CardContent>
      </Card>

      {/* Products & Personnel */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Produits ({t.products.length})</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {t.products.length > 0 ? (
              <ScrollArea className="max-h-64">
                <div className="space-y-1.5">
                  {t.products.map((p, i) => (
                    <p key={i} className="text-sm py-1">{p.name}</p>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <p className="text-sm text-muted-foreground py-4">Aucun produit identifié.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Personnel ({t.personnel.length})</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {t.personnel.length > 0 ? (
              <ScrollArea className="max-h-64">
                <div className="space-y-1.5">
                  {t.personnel.map((p, i) => (
                    <div key={i} className="flex items-center gap-2 py-1">
                      <p className="text-sm flex-1">{p.role}</p>
                      {p.count !== null && (
                        <Badge variant="secondary" className="text-xs">{p.count}</Badge>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <p className="text-sm text-muted-foreground py-4">Aucune exigence de personnel identifiée.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ============================================================================
// Admin & Financial Tab (CCAP)
// ============================================================================
function AdminTab({ analysis }: { analysis: FullAnalysis }) {
  const a = analysis.adminClauses;

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">{a.summary}</p>

      {/* Penalties */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-500" />
            <CardTitle className="text-base">Pénalités ({a.penalties.length})</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {a.penalties.length > 0 ? (
            <ScrollArea className="max-h-96">
              <div className="space-y-2">
                {a.penalties.map((p, i) => (
                  <div key={i} className="rounded-lg border border-red-500/20 bg-red-500/5 p-3">
                    <p className="text-sm">{p.description}</p>
                    <div className="flex gap-2 mt-2">
                      {p.amount && <Badge variant="outline" className="text-red-500 border-red-500/30">{p.amount}</Badge>}
                      {p.maxAmount && <Badge variant="outline" className="text-orange-500">Max: {p.maxAmount}</Badge>}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          ) : (
            <p className="text-sm text-muted-foreground py-4">Aucune pénalité identifiée.</p>
          )}
        </CardContent>
      </Card>

      {/* Social & Obligations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Clauses Sociales ({a.socialClauses.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {a.socialClauses.length > 0 ? (
              <ScrollArea className="max-h-64">
                <div className="space-y-2">
                  {a.socialClauses.map((c, i) => (
                    <p key={i} className="text-sm py-1 border-b border-border/50 last:border-0">{c}</p>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <p className="text-sm text-muted-foreground py-4">Aucune clause sociale identifiée.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Assurances ({a.insurance.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {a.insurance.length > 0 ? (
              <ScrollArea className="max-h-64">
                <div className="space-y-2">
                  {a.insurance.map((ins, i) => (
                    <p key={i} className="text-sm py-1 border-b border-border/50 last:border-0">{ins}</p>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <p className="text-sm text-muted-foreground py-4">Aucune exigence d&apos;assurance identifiée.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Price revision & guarantee */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Révision des Prix</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{a.priceRevision}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Garantie</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{a.guarantee}</p>
          </CardContent>
        </Card>
      </div>

      {/* Obligations */}
      {a.obligations.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Obligations ({a.obligations.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="max-h-64">
              <div className="space-y-2">
                {a.obligations.map((o, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-primary mt-1 shrink-0">•</span>
                    <p className="text-sm">{o}</p>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ============================================================================
// Pricing Tab
// ============================================================================
function PricingTab({ analysis }: { analysis: FullAnalysis }) {
  const p = analysis.pricingData;
  const b = analysis.budgetEstimate;

  return (
    <div className="space-y-6">
      {/* Budget Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-primary/30">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Total HT</p>
            <p className="text-xl font-bold text-primary">{formatCurrency(b.totalHT)}</p>
          </CardContent>
        </Card>
        <Card className="border-emerald-500/30">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Total TTC</p>
            <p className="text-xl font-bold text-emerald-500">{formatCurrency(b.totalTTC)}</p>
          </CardContent>
        </Card>
        {b.annualHT > 0 && (
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">Annuel HT</p>
              <p className="text-lg font-bold">{formatCurrency(b.annualHT)}</p>
            </CardContent>
          </Card>
        )}
        {b.monthlyHT > 0 && (
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">Mensuel HT</p>
              <p className="text-lg font-bold">{formatCurrency(b.monthlyHT)}</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Breakdown */}
      {b.breakdown.length > 0 && b.breakdown.some((x) => x.amount > 0) && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Répartition Budgétaire</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {b.breakdown.map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-sm w-48 shrink-0">{item.category}</span>
                  <div className="flex-1 h-3 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                  <span className="text-sm font-mono w-16 text-right">{item.percentage}%</span>
                  {item.amount > 0 && (
                    <span className="text-sm text-muted-foreground w-28 text-right">{formatCurrency(item.amount)}</span>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Notes */}
      {b.notes.length > 0 && (
        <div className="space-y-1.5">
          {b.notes.map((note, i) => (
            <p key={i} className="text-xs text-muted-foreground flex items-start gap-2">
              <span className="text-primary mt-0.5">ℹ</span> {note}
            </p>
          ))}
        </div>
      )}

      {/* DPGF */}
      {p.dpgfItems.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">DPGF — {p.dpgfItems.length} postes</CardTitle>
            </div>
            <CardDescription>{p.notes}</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="max-h-96">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">Article</TableHead>
                    <TableHead>Désignation</TableHead>
                    <TableHead className="w-16 text-center">Unité</TableHead>
                    <TableHead className="w-16 text-right hidden sm:table-cell">Qté</TableHead>
                    <TableHead className="w-24 text-right hidden sm:table-cell">P.U. HT</TableHead>
                    <TableHead className="w-24 text-right">Total HT</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {p.dpgfItems.map((item, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-mono text-xs">{item.article}</TableCell>
                      <TableCell className="text-sm max-w-xs truncate">{item.designation}</TableCell>
                      <TableCell className="text-center text-xs">{item.unit}</TableCell>
                      <TableCell className="text-right text-xs hidden sm:table-cell">
                        {item.quantity !== null ? item.quantity.toLocaleString("fr-FR") : "—"}
                      </TableCell>
                      <TableCell className="text-right text-xs hidden sm:table-cell">
                        {item.unitPrice !== null ? formatCurrency(item.unitPrice) : "—"}
                      </TableCell>
                      <TableCell className="text-right text-sm font-medium">
                        {item.total !== null ? formatCurrency(item.total) : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* BPU */}
      {p.bpuItems.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">BPU — {p.bpuItems.length} postes</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="max-h-96">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">Article</TableHead>
                    <TableHead>Désignation</TableHead>
                    <TableHead className="w-16 text-center">Unité</TableHead>
                    <TableHead className="w-24 text-right">P.U. HT</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {p.bpuItems.map((item, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-mono text-xs">{item.article}</TableCell>
                      <TableCell className="text-sm max-w-xs truncate">{item.designation}</TableCell>
                      <TableCell className="text-center text-xs">{item.unit}</TableCell>
                      <TableCell className="text-right text-sm font-medium">
                        {item.unitPrice !== null ? formatCurrency(item.unitPrice) : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {p.dpgfItems.length === 0 && p.bpuItems.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <FileSpreadsheet className="h-10 w-10 text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground">
              {p.notes || "Aucun tableau de prix structuré n&apos;a pu être extrait des documents Excel."}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ============================================================================
// Risks Tab
// ============================================================================
function RisksTab({ analysis }: { analysis: FullAnalysis }) {
  const { risks, recommendations } = analysis;

  return (
    <div className="space-y-6">
      {/* Risk matrix */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-500" />
            <CardTitle className="text-base">Matrice des Risques ({risks.length})</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {risks.map((risk) => {
              const isHigh = risk.probability === "élevé" && risk.impact === "élevé";
              const isMed = risk.probability === "élevé" || risk.impact === "élevé";

              return (
                <div
                  key={risk.id}
                  className={`rounded-lg border p-4 ${
                    isHigh
                      ? "border-red-500/30 bg-red-500/5"
                      : isMed
                        ? "border-orange-500/30 bg-orange-500/5"
                        : "border-yellow-500/20 bg-yellow-500/5"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">{risk.id}</span>
                      <Badge variant="outline" className="text-xs">{risk.category}</Badge>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <Badge
                        variant="outline"
                        className={`text-xs ${
                          risk.probability === "élevé"
                            ? "text-red-500 border-red-500/30"
                            : risk.probability === "moyen"
                              ? "text-orange-500 border-orange-500/30"
                              : "text-emerald-500 border-emerald-500/30"
                        }`}
                      >
                        P: {risk.probability}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={`text-xs ${
                          risk.impact === "élevé"
                            ? "text-red-500 border-red-500/30"
                            : risk.impact === "moyen"
                              ? "text-orange-500 border-orange-500/30"
                              : "text-emerald-500 border-emerald-500/30"
                        }`}
                      >
                        I: {risk.impact}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-sm mb-2">{risk.description}</p>
                  <div className="flex items-start gap-2 rounded-md bg-background/50 p-2">
                    <Lightbulb className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                    <p className="text-xs text-muted-foreground">{risk.mitigation}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Recommendations */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">Recommandations ({recommendations.length})</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...recommendations]
              .sort((a, b) => {
                const p = { haute: 0, moyenne: 1, basse: 2 };
                return (p[a.priority] ?? 3) - (p[b.priority] ?? 3);
              })
              .map((rec) => (
                <div key={rec.id} className="rounded-lg border p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-xs text-muted-foreground">{rec.id}</span>
                        <Badge variant="outline" className="text-xs">{rec.category}</Badge>
                      </div>
                      <p className="text-sm font-medium">{rec.title}</p>
                    </div>
                    <Badge
                      className={`shrink-0 text-xs ${
                        rec.priority === "haute"
                          ? "bg-red-500/10 text-red-500 border-red-500/30"
                          : rec.priority === "moyenne"
                            ? "bg-orange-500/10 text-orange-500 border-orange-500/30"
                            : "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                      }`}
                      variant="outline"
                    >
                      {rec.priority.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">{rec.description}</p>
                  <div className="flex items-start gap-2 rounded-md bg-primary/5 p-2">
                    <Target className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                    <p className="text-xs">{rec.action}</p>
                  </div>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================================
// Export Tab
// ============================================================================
function ExportTab({ analysis }: { analysis: FullAnalysis }) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const response = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysis }),
      });

      if (!response.ok) throw new Error("Export failed");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Analyse_${analysis.metadata.reference || analysis.id}.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      alert("Erreur lors de l'export du rapport.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Exporter le Rapport</CardTitle>
          <CardDescription>
            Téléchargez le rapport d&apos;analyse complet au format Microsoft Word (.docx).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-dashed p-6 text-center">
            <FileText className="h-12 w-12 text-primary mx-auto mb-3" />
            <p className="text-sm font-medium mb-1">Rapport d&apos;Analyse Complet</p>
            <p className="text-xs text-muted-foreground mb-4">
              Inclut : Synthèse, CCTP, CCAP, Analyse financière, Risques, Recommandations
            </p>
            <Button onClick={handleExport} disabled={isExporting} className="gap-2">
              {isExporting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Génération...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  Télécharger le rapport DOCX
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-primary">{analysis.documents.length}</p>
            <p className="text-xs text-muted-foreground">Documents</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{analysis.risks.length}</p>
            <p className="text-xs text-muted-foreground">Risques</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{analysis.recommendations.length}</p>
            <p className="text-xs text-muted-foreground">Recommandations</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-emerald-500">
              {analysis.recommendations.filter((r) => r.priority === "haute").length}
            </p>
            <p className="text-xs text-muted-foreground">Priorité haute</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ============================================================================
// Analysis View
// ============================================================================
function AnalysisView() {
  const { analysis, steps, isProcessing, setView, reset } = useAppStore();

  if (isProcessing) {
    return (
      <div className="container mx-auto px-4 md:px-6 py-8 max-w-2xl">
        <Card>
          <CardHeader className="text-center pb-4">
            <div className="flex items-center justify-center mb-4">
              <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                <Loader2 className="h-7 w-7 animate-spin text-primary" />
              </div>
            </div>
            <CardTitle className="text-xl">Analyse en cours...</CardTitle>
            <CardDescription>Traitement des documents et extraction des données</CardDescription>
          </CardHeader>
          <CardContent>
            <PipelineSteps steps={steps} />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!analysis) return null;

  return (
    <div className="container mx-auto px-4 md:px-6 py-6">
      {/* Back button */}
      <Button variant="ghost" className="gap-2 mb-4" onClick={() => { reset(); }}>
        <ArrowLeft className="h-4 w-4" />
        Nouvelle analyse
      </Button>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold">{analysis.metadata.title || "Analyse de Marché"}</h1>
        <div className="flex items-center gap-3 mt-2 flex-wrap">
          {analysis.metadata.reference && (
            <Badge variant="outline">Réf: {analysis.metadata.reference}</Badge>
          )}
          {analysis.metadata.buyer && (
            <Badge variant="outline" className="gap-1">
              <Building2 className="h-3 w-3" />
              {analysis.metadata.buyer}
            </Badge>
          )}
          {analysis.metadata.deadline && (
            <Badge variant="outline" className="gap-1">
              <Clock className="h-3 w-3" />
              {analysis.metadata.deadline}
            </Badge>
          )}
          <Badge variant="secondary" className="ml-auto">
            {formatDate(analysis.createdAt)}
          </Badge>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList className="w-full grid grid-cols-3 sm:grid-cols-6 mb-6">
          <TabsTrigger value="overview" className="text-xs gap-1">
            <FileCheck className="h-3 w-3 hidden sm:block" />
            Synthèse
          </TabsTrigger>
          <TabsTrigger value="technical" className="text-xs gap-1">
            <Target className="h-3 w-3 hidden sm:block" />
            CCTP
          </TabsTrigger>
          <TabsTrigger value="admin" className="text-xs gap-1">
            <Scale className="h-3 w-3 hidden sm:block" />
            CCAP
          </TabsTrigger>
          <TabsTrigger value="pricing" className="text-xs gap-1">
            <DollarSign className="h-3 w-3 hidden sm:block" />
            Prix
          </TabsTrigger>
          <TabsTrigger value="risks" className="text-xs gap-1">
            <AlertTriangle className="h-3 w-3 hidden sm:block" />
            Risques
          </TabsTrigger>
          <TabsTrigger value="export" className="text-xs gap-1">
            <Download className="h-3 w-3 hidden sm:block" />
            Export
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <OverviewTab analysis={analysis} />
        </TabsContent>
        <TabsContent value="technical">
          <TechnicalTab analysis={analysis} />
        </TabsContent>
        <TabsContent value="admin">
          <AdminTab analysis={analysis} />
        </TabsContent>
        <TabsContent value="pricing">
          <PricingTab analysis={analysis} />
        </TabsContent>
        <TabsContent value="risks">
          <RisksTab analysis={analysis} />
        </TabsContent>
        <TabsContent value="export">
          <ExportTab analysis={analysis} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ============================================================================
// Home View
// ============================================================================
function HomeView() {
  const {
    metadata,
    setMetadata,
    uploadedFiles,
    setUploadedFiles,
    isProcessing,
    setIsProcessing,
    processingMessage,
    setProcessingMessage,
    steps,
    setSteps,
    updateStep,
    setView,
    analysis,
    setAnalysis,
    addAnalysis,
    analyses,
    reset,
  } = useAppStore();

  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isScraping, setIsScraping] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [activeHomeTab, setActiveHomeTab] = useState<"url" | "upload">("url");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle URL scraping
  const handleScrape = useCallback(async () => {
    if (!url.trim()) {
      setError("Veuillez entrer une URL valide.");
      return;
    }

    setIsScraping(true);
    setError(null);

    try {
      const response = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors du scraping.");
      }

      setMetadata(data.metadata);
      setActiveHomeTab("upload");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setIsScraping(false);
    }
  }, [url, setMetadata]);

  // Handle file upload
  const handleFileUpload = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;

      setIsUploading(true);
      setError(null);

      try {
        const formData = new FormData();
        for (const file of Array.from(files)) {
          formData.append("files", file);
        }

        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Erreur lors du téléchargement.");
        }

        setUploadedFiles(data.files);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        setError(msg);
      } finally {
        setIsUploading(false);
      }
    },
    [setUploadedFiles]
  );

  // Handle full analysis
  const handleAnalyze = useCallback(async () => {
    if (uploadedFiles.length === 0) {
      setError("Veuillez d'abord télécharger des fichiers.");
      return;
    }

    setIsProcessing(true);
    setError(null);
    setView("analysis");

    // Reset steps
    const defaultSteps = [
      { id: "scrape", name: "Extraction des données", description: "Récupération des informations du marché", status: "pending" as const },
      { id: "parse", name: "Analyse des documents", description: "Extraction du contenu des fichiers", status: "pending" as const },
      { id: "technical", name: "Spécifications techniques", description: "Analyse du CCTP", status: "pending" as const },
      { id: "admin", name: "Clauses administratives", description: "Analyse du CCAP", status: "pending" as const },
      { id: "pricing", name: "Analyse financière", description: "DPGF / BPU", status: "pending" as const },
      { id: "risks", name: "Évaluation des risques", description: "Matrice des risques", status: "pending" as const },
      { id: "recommendations", name: "Recommandations", description: "Stratégie et actions", status: "pending" as const },
      { id: "report", name: "Rapport final", description: "Compilation complète", status: "pending" as const },
    ];
    setSteps(defaultSteps);

    try {
      // Step 1: Scrape (already done if we have metadata)
      updateStep("scrape", { status: "running", detail: "Extraction..." });
      setProcessingMessage("Extraction des données du marché...");
      await new Promise((r) => setTimeout(r, 300));
      updateStep("scrape", { status: "completed" });

      // Step 2: Parse documents
      updateStep("parse", { status: "running", detail: "Analyse des documents..." });
      setProcessingMessage("Analyse des documents...");

      // Upload files and get analysis in one step
      const formData = new FormData();
      for (const file of Array.from(fileInputRef.current?.files || [])) {
        formData.append("files", file);
      }
      if (metadata) {
        formData.append("metadata", JSON.stringify(metadata));
      }

      const response = await fetch("/api/analyze", {
        method: "PUT",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors de l'analyse.");
      }

      updateStep("parse", { status: "completed" });

      // Steps 3-7: Already done server-side
      const stepIds = ["technical", "admin", "pricing", "risks", "recommendations"];
      for (const id of stepIds) {
        updateStep(id, { status: "running" });
        setProcessingMessage(`Analyse : ${id}...`);
        await new Promise((r) => setTimeout(r, 400));
        updateStep(id, { status: "completed" });
      }

      // Step 8: Report
      updateStep("report", { status: "running" });
      setProcessingMessage("Compilation du rapport final...");
      await new Promise((r) => setTimeout(r, 300));
      updateStep("report", { status: "completed" });

      // Set analysis result
      setAnalysis(data.analysis);
      addAnalysis({
        id: data.analysis.id,
        title: data.analysis.metadata.title,
        reference: data.analysis.metadata.reference,
        buyer: data.analysis.metadata.buyer,
        status: "completed",
        createdAt: data.analysis.createdAt,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      // Mark current step as error
      const currentStep = steps.find((s) => s.status === "running");
      if (currentStep) {
        updateStep(currentStep.id, { status: "error" });
      }
    } finally {
      setIsProcessing(false);
      setProcessingMessage("");
    }
  }, [
    uploadedFiles,
    metadata,
    steps,
    setView,
    setSteps,
    updateStep,
    setProcessingMessage,
    setAnalysis,
    addAnalysis,
  ]);

  const handleDropZone = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      handleFileUpload(e.dataTransfer.files);
    },
    [handleFileUpload]
  );

  return (
    <div className="container mx-auto px-4 md:px-6 py-8">
      {/* Hero */}
      <div className="max-w-3xl mx-auto text-center mb-10">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="h-12 w-12 rounded-xl bg-primary flex items-center justify-center">
            <Search className="h-6 w-6 text-primary-foreground" />
          </div>
          <div className="text-left">
            <h1 className="text-2xl font-bold tracking-tight">MarchePublik</h1>
            <p className="text-xs text-muted-foreground">Analyseur de Marchés Publics</p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground max-w-lg mx-auto">
          Analysez automatiquement les appels d&apos;offres de marches-publics.gouv.fr.
          Extraction des données, analyse des risques, recommandations stratégiques.
        </p>
      </div>

      {/* Input Section */}
      <div className="max-w-2xl mx-auto space-y-6">
        {/* URL / Upload Tabs */}
        <Card>
          <CardContent className="p-6">
            <Tabs value={activeHomeTab} onValueChange={(v) => setActiveHomeTab(v as "url" | "upload")}>
              <TabsList className="w-full grid grid-cols-2 mb-4">
                <TabsTrigger value="url" className="gap-2 text-xs">
                  <Globe className="h-3.5 w-3.5" />
                  URL du marché
                </TabsTrigger>
                <TabsTrigger value="upload" className="gap-2 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  Fichiers DCE
                </TabsTrigger>
              </TabsList>

              {/* URL Tab */}
              <TabsContent value="url">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Lien de la consultation</label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="https://www.marches-publics.gouv.fr/app.php/entreprise/consultation/..."
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        className="flex-1 text-sm"
                        disabled={isScraping}
                      />
                      <Button
                        onClick={handleScrape}
                        disabled={isScraping || !url.trim()}
                        className="shrink-0 gap-2"
                      >
                        {isScraping ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Analyse...
                          </>
                        ) : (
                          <>
                            <Search className="h-4 w-4" />
                            Extraire
                          </>
                        )}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Collez l&apos;URL d&apos;une consultation depuis marches-publics.gouv.fr
                    </p>
                  </div>

                  {metadata && (
                    <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-2">
                      <p className="text-sm font-medium text-primary flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />
                        Données extraites
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-muted-foreground">Référence :</span>{" "}
                          <span className="font-medium">{metadata.reference || "—"}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Acheteur :</span>{" "}
                          <span className="font-medium">{metadata.buyer || "—"}</span>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-muted-foreground">Objet :</span>{" "}
                          <span className="font-medium">{metadata.object || "—"}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Date limite :</span>{" "}
                          <span className="font-medium">{metadata.deadline || "—"}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Documents :</span>{" "}
                          <span className="font-medium">{metadata.documentLinks.length} lien(s)</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* Upload Tab */}
              <TabsContent value="upload">
                <div className="space-y-4">
                  <div
                    className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDropZone}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm font-medium mb-1">
                      Glissez vos fichiers ici ou cliquez pour sélectionner
                    </p>
                    <p className="text-xs text-muted-foreground">
                      PDF, Excel (.xls, .xlsx), Word (.doc, .docx), ZIP — DCE complet ou fichiers individuels
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      multiple
                      accept=".pdf,.xlsx,.xls,.docx,.doc,.zip"
                      onChange={(e) => handleFileUpload(e.target.files)}
                    />
                  </div>

                  {isUploading && (
                    <div className="flex items-center gap-2 justify-center py-2">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      <span className="text-sm text-muted-foreground">Analyse des fichiers...</span>
                    </div>
                  )}

                  {uploadedFiles.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium">
                        {uploadedFiles.length} fichier(s) chargé(s)
                      </p>
                      <ScrollArea className="max-h-48">
                        <div className="space-y-1.5">
                          {uploadedFiles.map((file, i) => (
                            <div key={i} className="flex items-center gap-2 rounded-md border p-2.5">
                              <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium truncate">{file.filename}</p>
                                <p className="text-[10px] text-muted-foreground">
                                  {(file.size / 1024).toFixed(1)} Ko
                                </p>
                              </div>
                              <Badge variant="outline" className="text-[10px] shrink-0">
                                {file.documentType}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Error */}
        {error && (
          <Card className="border-red-500/30 bg-red-500/5">
            <CardContent className="p-4 flex items-start gap-2">
              <XCircle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
              <p className="text-sm text-red-500">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Analyze Button */}
        <Button
          className="w-full gap-2 py-6 text-base"
          size="lg"
          onClick={handleAnalyze}
          disabled={uploadedFiles.length === 0 || isProcessing}
        >
          {isProcessing ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Analyse en cours...
            </>
          ) : (
            <>
              <Zap className="h-5 w-5" />
              Lancer l&apos;analyse complète
            </>
          )}
        </Button>

        {/* Recent analyses */}
        {analyses.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="text-base">Analyses récentes</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {analyses.slice(0, 5).map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted/50 transition-colors"
                  >
                    <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{a.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {a.reference && `Réf: ${a.reference} · `}
                        {formatDate(a.createdAt)}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs shrink-0">Complétée</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Features */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
          {[
            {
              icon: FileCheck,
              title: "Extraction automatique",
              desc: "CCTP, CCAP, DPGF, BPU, RC — tous les documents sont analysés",
            },
            {
              icon: AlertTriangle,
              title: "Matrice des risques",
              desc: "Identification et classification des risques par catégorie",
            },
            {
              icon: Lightbulb,
              title: "Recommandations",
              desc: "Plan d'action stratégique avec priorités et actions concrètes",
            },
          ].map((f) => (
            <Card key={f.title} className="border-dashed">
              <CardContent className="p-4 text-center">
                <f.icon className="h-6 w-6 text-primary mx-auto mb-2" />
                <p className="text-sm font-medium">{f.title}</p>
                <p className="text-xs text-muted-foreground mt-1">{f.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Main Page (Routes between Home and Analysis views)
// ============================================================================
export default function HomePage() {
  const { view } = useAppStore();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-14 items-center px-4 md:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Search className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-sm font-semibold leading-none">MarchePublik</h1>
              <p className="text-[10px] text-muted-foreground leading-none mt-0.5">
                Analyseur de Marchés Publics
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1">
        {view === "home" && <HomeView />}
        {view === "analysis" && <AnalysisView />}
      </main>

      {/* Footer */}
      <footer className="border-t py-4 mt-auto">
        <div className="container mx-auto px-4 md:px-6 flex items-center justify-between text-xs text-muted-foreground">
          <p>MarchePublik — Analyse automatique de marchés publics</p>
          <p>Données extraites de marches-publics.gouv.fr</p>
        </div>
      </footer>
    </div>
  );
}
