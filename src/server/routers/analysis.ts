import { z } from "zod";
import { router, orgProcedure } from "../trpc";
import { runFullBookAnalysis } from "@/lib/analysis-engine";

export const analysisRouter = router({
  /** List all analyses for the org. */
  list: orgProcedure.query(async ({ ctx }) => {
    const org = await ctx.db.organization.findFirst({
      where: { clerkOrgId: ctx.orgId },
    });
    if (!org) return [];

    return ctx.db.analysis.findMany({
      where: { orgId: org.id },
      orderBy: { createdAt: "desc" },
      include: {
        dataSource: { select: { name: true, type: true } },
        _count: {
          select: {
            crossSellInsights: true,
            coverageGaps: true,
            retentionRisks: true,
            carrierConcentrations: true,
          },
        },
      },
    });
  }),

  /** Get a single analysis with all its insights. */
  getById: orgProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const org = await ctx.db.organization.findFirst({
        where: { clerkOrgId: ctx.orgId },
      });
      if (!org) throw new Error("Organization not found");

      const analysis = await ctx.db.analysis.findFirst({
        where: { id: input.id, orgId: org.id },
        include: {
          dataSource: { select: { name: true, type: true } },
          crossSellInsights: {
            include: { client: { select: { id: true, name: true } } },
            orderBy: { priority: "asc" },
          },
          coverageGaps: {
            include: {
              client: { select: { id: true, name: true } },
              policy: { select: { id: true, policyNumber: true, lineOfBusiness: true } },
            },
            orderBy: { severity: "asc" },
          },
          retentionRisks: {
            include: { client: { select: { id: true, name: true } } },
            orderBy: { riskScore: "desc" },
          },
          carrierConcentrations: {
            orderBy: { percentageOfBook: "desc" },
          },
        },
      });

      return analysis;
    }),

  /** Trigger a new full-book analysis. */
  trigger: orgProcedure
    .input(
      z
        .object({
          dataSourceId: z.string().optional(),
        })
        .optional()
    )
    .mutation(async ({ ctx, input }) => {
      const org = await ctx.db.organization.findFirst({
        where: { clerkOrgId: ctx.orgId },
      });
      if (!org) throw new Error("Organization not found");

      // Create the analysis record
      const analysis = await ctx.db.analysis.create({
        data: {
          orgId: org.id,
          dataSourceId: input?.dataSourceId ?? null,
          type: "FULL_BOOK",
          status: "PENDING",
        },
      });

      // Run analysis in background (fire-and-forget)
      runFullBookAnalysis(analysis.id).catch(console.error);

      return analysis;
    }),

  /** Get the latest completed analysis. */
  getLatest: orgProcedure.query(async ({ ctx }) => {
    const org = await ctx.db.organization.findFirst({
      where: { clerkOrgId: ctx.orgId },
    });
    if (!org) return null;

    return ctx.db.analysis.findFirst({
      where: { orgId: org.id, status: "COMPLETED" },
      orderBy: { completedAt: "desc" },
      include: {
        _count: {
          select: {
            crossSellInsights: true,
            coverageGaps: true,
            retentionRisks: true,
          },
        },
      },
    });
  }),

  /** Update a cross-sell insight status. */
  updateInsightStatus: orgProcedure
    .input(
      z.object({
        insightId: z.string(),
        status: z.enum(["NEW", "CONTACTED", "CONVERTED", "DISMISSED"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const org = await ctx.db.organization.findFirst({
        where: { clerkOrgId: ctx.orgId },
      });
      if (!org) throw new Error("Organization not found");

      return ctx.db.crossSellInsight.update({
        where: { id: input.insightId, orgId: org.id },
        data: { status: input.status },
      });
    }),
});
