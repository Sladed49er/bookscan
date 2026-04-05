import { db } from "@/lib/db";
import { validateApiKey } from "@/lib/api-auth";

export async function GET(request: Request) {
  const auth = await validateApiKey(request);
  if (!auth) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [clientCount, policyCount, lastSync, lastAnalysis] = await Promise.all([
    db.client.count({ where: { orgId: auth.orgId } }),
    db.policy.count({ where: { orgId: auth.orgId } }),
    db.dataSource.findFirst({
      where: { orgId: auth.orgId },
      orderBy: { lastSyncAt: "desc" },
      select: { lastSyncAt: true, type: true, name: true },
    }),
    db.analysis.findFirst({
      where: { orgId: auth.orgId },
      orderBy: { createdAt: "desc" },
      select: { id: true, status: true, createdAt: true, completedAt: true },
    }),
  ]);

  return Response.json({
    status: "connected",
    organization: auth.orgId,
    data: {
      totalClients: clientCount,
      totalPolicies: policyCount,
    },
    lastSync: lastSync
      ? {
          at: lastSync.lastSyncAt,
          source: lastSync.name,
          type: lastSync.type,
        }
      : null,
    lastAnalysis: lastAnalysis,
    timestamp: new Date().toISOString(),
  });
}
