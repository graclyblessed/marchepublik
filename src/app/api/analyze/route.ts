import { NextRequest, NextResponse } from "next/server";
import { runAgentPipeline } from "@/lib/agents";

export async function POST(request: NextRequest) {
  try {
    const { rfp_text, company_info } = await request.json();

    if (!rfp_text || typeof rfp_text !== "string") {
      return NextResponse.json(
        { error: "rfp_text is required and must be a string" },
        { status: 400 }
      );
    }

    if (rfp_text.length < 100) {
      return NextResponse.json(
        { error: "RFP text is too short. Please provide at least 100 characters." },
        { status: 400 }
      );
    }

    const results = await runAgentPipeline(
      rfp_text,
      company_info || "",
      (id) => console.log(`[Agent] Started: ${id}`),
      (id, output) => console.log(`[Agent] Completed: ${id} (${output.length} chars)`),
      (id, error) => console.error(`[Agent] Error: ${id} - ${error}`)
    );

    const analysisId = `analysis-${Date.now().toString(36)}`;

    return NextResponse.json({
      analysis_id: analysisId,
      status: "completed",
      created_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
      results: {
        rfp_extraction: results.extract || "",
        technical_assessment: results.technical || "",
        financial_assessment: results.financial || "",
        legal_assessment: results.legal || "",
        debate_history: `**Proponent:**\n${results.proponent || ""}\n\n**Critic:**\n${results.critic || ""}`,
        optimization_plan: results.committee || "",
        final_proposal: results.writer || "",
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[API] Analysis error:", msg);
    return NextResponse.json(
      { error: `Analysis failed: ${msg}` },
      { status: 500 }
    );
  }
}
