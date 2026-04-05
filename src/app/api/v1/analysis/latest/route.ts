import { db } from "@/lib/db";
import { validateApiKey } from "@/lib/api-auth";

export async function GET(request: Request) {
  const auth = await validateApiKey(request);
  if (!auth) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const analysis = await db.analysis.findFirst({
    where: { orgId: auth.orgId, status: "COMPLETED" },
    orderBy: { completedAt: "desc" },
    include: {
      crossSellInsights: {
        include: { client: { select: { name: true, externalId: true } } },
      },
      coverageGaps: {
        include: {
          client: { select: { name: true, externalId: true } },
          policy: { select: { policyNumber: true, lineOfBusiness: true } },
        },
      },
      retentionRisks: {
        include: { client: { select: { name: true, externalId: true } } },
        orderBy: { riskScore: "desc" },
      },
      carrierConcentrations: {
        orderBy: { percentageOfBook: "desc" },
      },
    },
  });

  if (!analysis) {
    return Response.json(
      { error: "No completed analysis found" },
      { status: 404 }
    );
  }

  return Response.json({
    id: analysis.id,
    type: analysis.type,
    status: analysis.status,
    completedAt: analysis.completedAt,
    summary: analysis.summary,
    metrics: analysis.metrics,
    crossSellInsights: analysis.crossSellInsights,
    coverageGaps: analysis.coverageGaps,
    retentionRisks: analysis.retentionRisks,
    carrierConcentrations: analysis.carrierConcentrations,
  });
}
