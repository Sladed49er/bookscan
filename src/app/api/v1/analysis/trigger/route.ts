import { db } from "@/lib/db";
import { validateApiKey } from "@/lib/api-auth";
import { runFullBookAnalysis } from "@/lib/analysis-engine";

export async function POST(request: Request) {
  const auth = await validateApiKey(request);
  if (!auth) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Check for already-running analysis
  const running = await db.analysis.findFirst({
    where: {
      orgId: auth.orgId,
      status: { in: ["PENDING", "PROCESSING"] },
    },
  });

  if (running) {
    return Response.json(
      {
        error: "An analysis is already in progress",
        analysisId: running.id,
        status: running.status,
      },
      { status: 409 }
    );
  }

  const analysis = await db.analysis.create({
    data: {
      orgId: auth.orgId,
      type: "FULL_BOOK",
      status: "PENDING",
    },
  });

  // Run in background
  runFullBookAnalysis(analysis.id).catch(console.error);

  return Response.json({
    analysisId: analysis.id,
    status: "PENDING",
    message: "Analysis triggered. Poll GET /api/v1/analysis/latest to check results.",
  });
}
