import { db } from "@/lib/db";
import { anthropic } from "@/lib/anthropic";
import { pushCrossSellInsightsToAgencyMail } from "@/lib/integrations/agencymail";
import type { Client, Policy, Analysis } from "@/generated/prisma/client";

type ClientWithPolicies = Client & { policies: Policy[] };

interface AIInsight {
  crossSellOpportunities: {
    clientId: string;
    opportunityType: string;
    description: string;
    estimatedPremium: number | null;
    estimatedCommission: number | null;
    priority: "HIGH" | "MEDIUM" | "LOW";
  }[];
  coverageGaps: {
    clientId: string;
    policyId: string | null;
    gapType: string;
    description: string;
    severity: "HIGH" | "MEDIUM" | "LOW";
    recommendation: string;
  }[];
  retentionRisks: {
    clientId: string;
    riskScore: number;
    factors: string[];
    recommendedAction: string;
  }[];
}

/**
 * Run a full book analysis for an organization.
 */
export async function runFullBookAnalysis(analysisId: string): Promise<void> {
  const analysis = await db.analysis.findUnique({
    where: { id: analysisId },
  });

  if (!analysis) throw new Error("Analysis not found");

  // Mark as processing
  await db.analysis.update({
    where: { id: analysisId },
    data: { status: "PROCESSING", startedAt: new Date() },
  });

  try {
    // Pull all clients with policies for the org
    const clients = await db.client.findMany({
      where: { orgId: analysis.orgId },
      include: { policies: true },
    });

    if (clients.length === 0) {
      await db.analysis.update({
        where: { id: analysisId },
        data: {
          status: "COMPLETED",
          completedAt: new Date(),
          summary: "No clients found in the book of business. Upload data to get started.",
          metrics: {},
        },
      });
      return;
    }

    // Process in batches for large books
    const BATCH_SIZE = 50;
    const allInsights: AIInsight = {
      crossSellOpportunities: [],
      coverageGaps: [],
      retentionRisks: [],
    };

    for (let i = 0; i < clients.length; i += BATCH_SIZE) {
      const batch = clients.slice(i, i + BATCH_SIZE);
      const batchInsights = await analyzeClientBatch(batch);
      allInsights.crossSellOpportunities.push(...batchInsights.crossSellOpportunities);
      allInsights.coverageGaps.push(...batchInsights.coverageGaps);
      allInsights.retentionRisks.push(...batchInsights.retentionRisks);
    }

    // Calculate carrier concentration
    const carrierMap = new Map<string, { count: number; premium: number }>();
    let totalPremium = 0;

    for (const client of clients) {
      for (const policy of client.policies) {
        if (policy.status === "ACTIVE") {
          const existing = carrierMap.get(policy.carrier) ?? { count: 0, premium: 0 };
          existing.count += 1;
          existing.premium += policy.premium;
          carrierMap.set(policy.carrier, existing);
          totalPremium += policy.premium;
        }
      }
    }

    // Store carrier concentration
    const carrierConcentrations = Array.from(carrierMap.entries()).map(([carrier, data]) => ({
      orgId: analysis.orgId,
      analysisId: analysis.id,
      carrier,
      policyCount: data.count,
      totalPremium: data.premium,
      percentageOfBook: totalPremium > 0 ? (data.premium / totalPremium) * 100 : 0,
      riskLevel:
        totalPremium > 0 && (data.premium / totalPremium) * 100 > 40
          ? ("HIGH" as const)
          : totalPremium > 0 && (data.premium / totalPremium) * 100 > 25
            ? ("MEDIUM" as const)
            : ("LOW" as const),
    }));

    // Store everything in a transaction
    await db.$transaction(async (tx) => {
      // Cross-sell insights
      if (allInsights.crossSellOpportunities.length > 0) {
        await tx.crossSellInsight.createMany({
          data: allInsights.crossSellOpportunities.map((opp) => ({
            orgId: analysis.orgId,
            analysisId: analysis.id,
            clientId: opp.clientId,
            opportunityType: opp.opportunityType,
            description: opp.description,
            estimatedPremium: opp.estimatedPremium,
            estimatedCommission: opp.estimatedCommission,
            priority: opp.priority,
          })),
        });
      }

      // Coverage gaps
      if (allInsights.coverageGaps.length > 0) {
        await tx.coverageGap.createMany({
          data: allInsights.coverageGaps.map((gap) => ({
            orgId: analysis.orgId,
            analysisId: analysis.id,
            clientId: gap.clientId,
            policyId: gap.policyId,
            gapType: gap.gapType,
            description: gap.description,
            severity: gap.severity,
            recommendation: gap.recommendation,
          })),
        });
      }

      // Retention risks
      if (allInsights.retentionRisks.length > 0) {
        await tx.retentionRisk.createMany({
          data: allInsights.retentionRisks.map((risk) => ({
            orgId: analysis.orgId,
            analysisId: analysis.id,
            clientId: risk.clientId,
            riskScore: risk.riskScore,
            factors: risk.factors,
            recommendedAction: risk.recommendedAction,
          })),
        });
      }

      // Carrier concentrations
      if (carrierConcentrations.length > 0) {
        await tx.carrierConcentration.createMany({
          data: carrierConcentrations,
        });
      }
    });

    // Generate executive summary
    const summary = await generateExecutiveSummary(
      clients,
      allInsights,
      carrierConcentrations,
      totalPremium
    );

    // Calculate aggregate metrics
    const activePolicies = clients.flatMap((c) => c.policies.filter((p) => p.status === "ACTIVE"));
    const lobBreakdown: Record<string, { count: number; premium: number }> = {};
    for (const policy of activePolicies) {
      const lob = policy.lineOfBusiness;
      if (!lobBreakdown[lob]) lobBreakdown[lob] = { count: 0, premium: 0 };
      lobBreakdown[lob].count += 1;
      lobBreakdown[lob].premium += policy.premium;
    }

    const metrics = {
      totalClients: clients.length,
      totalPolicies: activePolicies.length,
      totalPremium,
      avgPoliciesPerClient: clients.length > 0 ? activePolicies.length / clients.length : 0,
      avgPremiumPerClient: clients.length > 0 ? totalPremium / clients.length : 0,
      crossSellOpportunities: allInsights.crossSellOpportunities.length,
      coverageGaps: allInsights.coverageGaps.length,
      highRiskClients: allInsights.retentionRisks.filter((r) => r.riskScore >= 70).length,
      lobBreakdown,
      carrierCount: carrierMap.size,
    };

    // Mark analysis as complete
    await db.analysis.update({
      where: { id: analysisId },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
        summary,
        metrics,
      },
    });

    // Push cross-sell insights to AgencyMail (fire-and-forget)
    pushCrossSellInsightsToAgencyMail(analysisId).catch((err) =>
      console.error("[Integration] AgencyMail post-analysis push error:", err)
    );
  } catch (error) {
    console.error("Analysis failed:", error);
    await db.analysis.update({
      where: { id: analysisId },
      data: {
        status: "FAILED",
        completedAt: new Date(),
        summary: `Analysis failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
    });
  }
}

/**
 * Analyze a batch of clients using Claude AI.
 */
async function analyzeClientBatch(clients: ClientWithPolicies[]): Promise<AIInsight> {
  const clientSummaries = clients.map((client) => ({
    id: client.id,
    name: client.name,
    clientSince: client.clientSince?.toISOString().split("T")[0] ?? "unknown",
    state: client.state ?? "unknown",
    policyCount: client.policies.length,
    activePolicies: client.policies
      .filter((p) => p.status === "ACTIVE")
      .map((p) => ({
        id: p.id,
        line: p.lineOfBusiness,
        carrier: p.carrier,
        premium: p.premium,
        effectiveDate: p.effectiveDate.toISOString().split("T")[0],
        expirationDate: p.expirationDate.toISOString().split("T")[0],
      })),
    totalPremium: client.policies
      .filter((p) => p.status === "ACTIVE")
      .reduce((sum, p) => sum + p.premium, 0),
  }));

  const systemPrompt = `You are an expert insurance agency consultant analyzing a book of business. For each client, identify:

1. Cross-sell opportunities - what additional lines of business or coverages should be offered based on their current portfolio
2. Coverage gaps - where existing policies may have insufficient limits or missing coverages for their profile
3. Retention risk factors - signals that a client may be at risk of leaving

Use industry standards for coverage recommendations. Consider:
- Homeowners should have umbrella coverage
- Auto + home clients are cross-sell targets for umbrella, jewelry, flood
- Commercial clients may need cyber, EPLI, professional liability
- Single-policy clients have higher retention risk
- Clients near renewal dates need attention
- Low premium-per-policy may indicate inadequate coverage

Respond with valid JSON only. No markdown, no explanation outside the JSON.`;

  const userPrompt = `Analyze these ${clientSummaries.length} clients and their policies:

${JSON.stringify(clientSummaries, null, 2)}

Return a JSON object with this exact structure:
{
  "crossSellOpportunities": [
    {
      "clientId": "the client's id",
      "opportunityType": "short label like 'Umbrella' or 'Cyber Liability'",
      "description": "specific explanation of the opportunity",
      "estimatedPremium": number or null,
      "estimatedCommission": number or null,
      "priority": "HIGH" | "MEDIUM" | "LOW"
    }
  ],
  "coverageGaps": [
    {
      "clientId": "the client's id",
      "policyId": "the policy's id or null",
      "gapType": "short label like 'Low Liability Limits'",
      "description": "specific explanation of the gap",
      "severity": "HIGH" | "MEDIUM" | "LOW",
      "recommendation": "specific recommendation"
    }
  ],
  "retentionRisks": [
    {
      "clientId": "the client's id",
      "riskScore": 0-100,
      "factors": ["list", "of", "risk", "factors"],
      "recommendedAction": "specific recommendation"
    }
  ]
}`;

  try {
    const response = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 4096,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    });

    const text =
      response.content[0].type === "text" ? response.content[0].text : "";

    // Parse the JSON response, stripping any markdown code fences
    const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed = JSON.parse(cleaned) as AIInsight;

    // Validate client IDs exist
    const validClientIds = new Set(clients.map((c) => c.id));

    return {
      crossSellOpportunities: (parsed.crossSellOpportunities ?? []).filter((o) =>
        validClientIds.has(o.clientId)
      ),
      coverageGaps: (parsed.coverageGaps ?? []).filter((g) =>
        validClientIds.has(g.clientId)
      ),
      retentionRisks: (parsed.retentionRisks ?? []).filter((r) =>
        validClientIds.has(r.clientId)
      ),
    };
  } catch (error) {
    console.error("AI analysis batch failed:", error);
    return { crossSellOpportunities: [], coverageGaps: [], retentionRisks: [] };
  }
}

/**
 * Generate an AI-powered executive summary of the analysis.
 */
async function generateExecutiveSummary(
  clients: ClientWithPolicies[],
  insights: AIInsight,
  carrierConcentrations: { carrier: string; percentageOfBook: number; riskLevel: string }[],
  totalPremium: number
): Promise<string> {
  const activePolicies = clients.flatMap((c) => c.policies.filter((p) => p.status === "ACTIVE"));
  const highRiskCarriers = carrierConcentrations.filter((c) => c.riskLevel === "HIGH");

  const prompt = `Write a concise executive summary (3-5 paragraphs) of an insurance agency book of business analysis. Use a professional, consultative tone.

Key metrics:
- Total clients: ${clients.length}
- Total active policies: ${activePolicies.length}
- Total written premium: $${totalPremium.toLocaleString()}
- Average policies per client: ${(activePolicies.length / Math.max(clients.length, 1)).toFixed(1)}
- Cross-sell opportunities found: ${insights.crossSellOpportunities.length}
- Coverage gaps identified: ${insights.coverageGaps.length}
- High-risk retention clients: ${insights.retentionRisks.filter((r) => r.riskScore >= 70).length}
- Carriers with concentration risk: ${highRiskCarriers.map((c) => `${c.carrier} (${c.percentageOfBook.toFixed(1)}%)`).join(", ") || "None"}

Top cross-sell types: ${[...new Set(insights.crossSellOpportunities.map((o) => o.opportunityType))].slice(0, 5).join(", ") || "None identified"}

Top gap types: ${[...new Set(insights.coverageGaps.map((g) => g.gapType))].slice(0, 5).join(", ") || "None identified"}

Write the summary with these sections:
1. Overview of the book
2. Key opportunities (cross-sell revenue potential)
3. Risk concerns (coverage gaps and retention)
4. Actionable recommendations (prioritized)

Do not use markdown formatting. Write in plain text paragraphs.`;

  try {
    const response = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    });

    return response.content[0].type === "text"
      ? response.content[0].text
      : "Executive summary generation failed.";
  } catch (error) {
    console.error("Executive summary generation failed:", error);
    return `Book analysis completed. Found ${insights.crossSellOpportunities.length} cross-sell opportunities, ${insights.coverageGaps.length} coverage gaps, and ${insights.retentionRisks.filter((r) => r.riskScore >= 70).length} high-risk retention clients across ${clients.length} total clients with $${totalPremium.toLocaleString()} in total premium.`;
  }
}
