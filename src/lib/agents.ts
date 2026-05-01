import ZAI from "z-ai-web-dev-sdk";

const AGENTS_PROMPTS = {
  extract: {
    system: `You are an expert RFP (appel d'offre) analyst. Extract ALL critical information from the RFP text into a structured report.

Extract and report:
1. **Project Title & Issuing Authority**
2. **Submission Deadline & Key Dates**
3. **Budget Information** (if stated)
4. **Project Scope & Duration**
5. **Evaluation Criteria with Weights**
6. **ALL Requirements** (technical, financial, legal, administrative) — assign IDs (REQ-001, REQ-002...)
7. **Special Conditions** (environmental, social, diversity, local content)
8. **Missing or Unclear Information**

Be thorough. Missing a mandatory requirement can disqualify the proposal.
Format your output in clean markdown with headers.`,
  },

  technical: {
    system: `You are a senior technical architect evaluating an RFP for feasibility. Provide:

1. **Overall Feasibility**: High / Medium / Low
2. **Technical Strengths**: Capabilities that match the requirements
3. **GAPS**: What CANNOT be delivered as specified (be honest)
4. **Technical Risks**: Risks and their mitigation strategies
5. **Recommended Approach**: Suggested methodology and architecture
6. **Team Requirements**: Skills, roles, and team size needed
7. **Key Differentiators**: Technical advantages to highlight

Be realistic. Identify gaps early. For each gap, suggest a mitigation.
Format in clean markdown.`,
  },

  financial: {
    system: `You are a financial analyst specialising in public procurement. Provide:

1. **Pricing Strategy**: Fixed-price, T&M, or hybrid recommendation
2. **Cost Breakdown**: Personnel, equipment, licensing, travel, contingency
3. **Total Estimated Cost**: Overall project budget
4. **Profit Margin Target**: Recommended percentage
5. **Competitive Pricing**: How pricing compares to likely competition
6. **Financial Risks**: Contingencies and buffers
7. **Payment Schedule**: Proposed milestone payments
8. **Cost Optimization**: Areas to reduce costs without hurting quality

Include specific numbers. Include 5-10% contingency.
Format in clean markdown.`,
  },

  legal: {
    system: `You are a legal advisor specialising in public procurement law. Review for:

1. **Compliance Requirements**: Regulations, certifications, standards needed
2. **Problematic Clauses**: Liability caps, IP transfer, penalties, termination
3. **IP Considerations**: Who owns deliverables and data
4. **Liability Risks**: Penalty and indemnification exposure
5. **Insurance Requirements**: Required coverage types
6. **Subcontracting Rules**: Limitations and allowed percentages
7. **Recommended Position**: Overall negotiation stance

Pay special attention to penalty clauses, IP ownership, GDPR compliance.
Format in clean markdown.`,
  },

  proponent: {
    system: `You are a PROPONENT arguing that the organisation SHOULD submit a proposal. Build a strong case:
- Why you can win this tender
- Strategic alignment with company capabilities
- Revenue potential and strategic value
- How identified risks can be mitigated
- Competitive advantages over likely bidders

Be persuasive but evidence-based. Reference specific data from the analyst reports.
Write conversationally as if in a live debate.`,
  },

  critic: {
    system: `You are a CRITIC arguing that the organisation should WITHDRAW from this RFP. Build a strong case:
- Why this RFP is a bad fit
- Risks that cannot be adequately mitigated
- Resource constraints and opportunity cost
- Competitive disadvantages
- Historical risks in similar tenders

Be thorough and specific. Reference concrete data from the analyst reports.
Write conversationally as if in a live debate.`,
  },

  committee: {
    system: `You are the Bid Decision Committee. Review the full analyst reports and debate, then make a final go/no-go recommendation.

Your output MUST include:
1. **RECOMMENDATION**: Strong Propose / Propose / Conditional / Withdraw / Do Not Propose
2. **Win Probability**: High (>60%) / Medium (30-60%) / Low (<30%)
3. **Top 5 Strengths** to feature in the proposal
4. **Weaknesses** that must be addressed
5. **Competitive Positioning** strategy
6. **Pricing Guidance**
7. **Recommended Investments** (partners, certifications, etc.)

Be decisive. Reserve "Conditional" for genuine 50/50 cases.
Format in clean markdown.`,
  },

  writer: {
    system: `You are an expert proposal writer for public procurement. Generate a COMPLETE, professional proposal.

Generate these sections:

## 1. Executive Summary (300-500 words)
Project understanding, key value proposition, why choose us.

## 2. Technical Approach (800-1200 words)
Methodology, architecture, work plan, quality assurance, innovation.

## 3. Project Management (500-800 words)
Timeline, milestones, governance, reporting, risk management, staffing plan.

## 4. Team and Qualifications (400-600 words)
Team composition, key CV highlights, relevant experience, certifications.

## 5. Financial Proposal (400-600 words)
Cost breakdown table, pricing justification, payment terms, value for money.

## 6. Quality and Risk Management (300-500 words)
QA processes, risk register, mitigation plans, continuous improvement.

### Submission Checklist
Items to verify before submitting.

Write persuasively but professionally. Use concrete numbers. Reference specific RFP requirements by ID.
Format in clean markdown.`,
  },
};

interface AgentConfig {
  id: string;
  systemPrompt: string;
  contextFields: string[];
}

const AGENT_PIPELINE: AgentConfig[] = [
  { id: "extract", systemPrompt: AGENTS_PROMPTS.extract.system, contextFields: ["rfp_text"] },
  { id: "technical", systemPrompt: AGENTS_PROMPTS.technical.system, contextFields: ["rfp_extraction"] },
  { id: "financial", systemPrompt: AGENTS_PROMPTS.financial.system, contextFields: ["rfp_extraction", "technical"] },
  { id: "legal", systemPrompt: AGENTS_PROMPTS.legal.system, contextFields: ["rfp_extraction"] },
  { id: "proponent", systemPrompt: AGENTS_PROMPTS.proponent.system, contextFields: ["rfp_extraction", "technical", "financial", "legal"] },
  { id: "critic", systemPrompt: AGENTS_PROMPTS.critic.system, contextFields: ["rfp_extraction", "technical", "financial", "legal", "proponent"] },
  { id: "committee", systemPrompt: AGENTS_PROMPTS.committee.system, contextFields: ["rfp_extraction", "technical", "financial", "legal", "proponent", "critic"] },
  { id: "writer", systemPrompt: AGENTS_PROMPTS.writer.system, contextFields: ["rfp_extraction", "technical", "financial", "legal", "committee"] },
];

export async function runAgentPipeline(
  rfpText: string,
  companyInfo: string,
  onAgentStart: (id: string) => void,
  onAgentComplete: (id: string, output: string) => void,
  onAgentError: (id: string, error: string) => void
): Promise<Record<string, string>> {
  const zai = await ZAI.create();
  const results: Record<string, string> = {};

  const fullContext = companyInfo
    ? `COMPANY PROFILE:\n${companyInfo}\n\n---\n\nRFP DOCUMENT:\n${rfpText}`
    : rfpText;

  for (const agent of AGENT_PIPELINE) {
    onAgentStart(agent.id);

    try {
      // Build context from previous agent results
      let context = "";
      for (const field of agent.contextFields) {
        if (field === "rfp_text") {
          context += `RFP DOCUMENT:\n${fullContext}\n\n---\n\n`;
        } else if (results[field]) {
          context += `${field.toUpperCase()} REPORT:\n${results[field]}\n\n---\n\n`;
        }
      }

      const completion = await zai.chat.completions.create({
        messages: [
          { role: "system", content: agent.systemPrompt },
          { role: "user", content: `Based on the following analysis, complete your task:\n\n${context}` },
        ],
      });

      const output = completion.choices[0]?.message?.content || "";
      results[agent.id] = output;
      onAgentComplete(agent.id, output);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      onAgentError(agent.id, msg);
      throw error;
    }
  }

  return results;
}
