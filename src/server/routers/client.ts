import { z } from "zod";
import { router, orgProcedure } from "../trpc";

export const clientRouter = router({
  /** List all clients with optional filters. */
  list: orgProcedure
    .input(
      z
        .object({
          search: z.string().optional(),
          page: z.number().min(1).default(1),
          limit: z.number().min(1).max(100).default(25),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const org = await ctx.db.organization.findFirst({
        where: { clerkOrgId: ctx.orgId },
      });
      if (!org) return { clients: [], total: 0 };

      const page = input?.page ?? 1;
      const limit = input?.limit ?? 25;
      const search = input?.search;

      const where = {
        orgId: org.id,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" as const } },
                { email: { contains: search, mode: "insensitive" as const } },
                { city: { contains: search, mode: "insensitive" as const } },
              ],
            }
          : {}),
      };

      const [clients, total] = await Promise.all([
        ctx.db.client.findMany({
          where,
          orderBy: { name: "asc" },
          skip: (page - 1) * limit,
          take: limit,
          include: {
            policies: {
              where: { status: "ACTIVE" },
              select: {
                id: true,
                lineOfBusiness: true,
                carrier: true,
                premium: true,
                expirationDate: true,
              },
            },
            _count: {
              select: {
                crossSellInsights: true,
                coverageGaps: true,
                retentionRisks: true,
              },
            },
          },
        }),
        ctx.db.client.count({ where }),
      ]);

      return { clients, total };
    }),

  /** Get a single client with full details. */
  getById: orgProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const org = await ctx.db.organization.findFirst({
        where: { clerkOrgId: ctx.orgId },
      });
      if (!org) throw new Error("Organization not found");

      return ctx.db.client.findFirst({
        where: { id: input.id, orgId: org.id },
        include: {
          policies: {
            orderBy: { effectiveDate: "desc" },
          },
          crossSellInsights: {
            orderBy: { priority: "asc" },
            include: { analysis: { select: { id: true, createdAt: true } } },
          },
          coverageGaps: {
            orderBy: { severity: "asc" },
            include: {
              policy: { select: { id: true, policyNumber: true, lineOfBusiness: true } },
            },
          },
          retentionRisks: {
            orderBy: { riskScore: "desc" },
            take: 1,
          },
          dataSource: { select: { name: true, type: true } },
        },
      });
    }),

  /** Get dashboard stats. */
  dashboardStats: orgProcedure.query(async ({ ctx }) => {
    const org = await ctx.db.organization.findFirst({
      where: { clerkOrgId: ctx.orgId },
    });
    if (!org) {
      return {
        totalClients: 0,
        totalPolicies: 0,
        totalPremium: 0,
        avgPoliciesPerClient: 0,
        recentAnalyses: [],
        carrierBreakdown: [],
        lobBreakdown: [],
        topClients: [],
      };
    }

    const [totalClients, totalPolicies, premiumAgg, recentAnalyses] = await Promise.all([
      ctx.db.client.count({ where: { orgId: org.id } }),
      ctx.db.policy.count({ where: { orgId: org.id, status: "ACTIVE" } }),
      ctx.db.policy.aggregate({
        where: { orgId: org.id, status: "ACTIVE" },
        _sum: { premium: true },
      }),
      ctx.db.analysis.findMany({
        where: { orgId: org.id },
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          _count: {
            select: { crossSellInsights: true, coverageGaps: true, retentionRisks: true },
          },
        },
      }),
    ]);

    const totalPremium = premiumAgg._sum.premium ?? 0;

    // Carrier breakdown
    const policies = await ctx.db.policy.findMany({
      where: { orgId: org.id, status: "ACTIVE" },
      select: { carrier: true, premium: true, lineOfBusiness: true },
    });

    const carrierMap = new Map<string, { count: number; premium: number }>();
    const lobMap = new Map<string, { count: number; premium: number }>();

    for (const p of policies) {
      const c = carrierMap.get(p.carrier) ?? { count: 0, premium: 0 };
      c.count++;
      c.premium += p.premium;
      carrierMap.set(p.carrier, c);

      const l = lobMap.get(p.lineOfBusiness) ?? { count: 0, premium: 0 };
      l.count++;
      l.premium += p.premium;
      lobMap.set(p.lineOfBusiness, l);
    }

    const carrierBreakdown = Array.from(carrierMap.entries())
      .map(([carrier, data]) => ({
        carrier,
        ...data,
        percentage: totalPremium > 0 ? (data.premium / totalPremium) * 100 : 0,
      }))
      .sort((a, b) => b.premium - a.premium);

    const lobBreakdown = Array.from(lobMap.entries())
      .map(([lob, data]) => ({
        lob,
        ...data,
        percentage: totalPremium > 0 ? (data.premium / totalPremium) * 100 : 0,
      }))
      .sort((a, b) => b.premium - a.premium);

    // Top clients by premium
    const clients = await ctx.db.client.findMany({
      where: { orgId: org.id },
      include: {
        policies: {
          where: { status: "ACTIVE" },
          select: { premium: true },
        },
      },
    });

    const topClients = clients
      .map((c) => ({
        id: c.id,
        name: c.name,
        totalPremium: c.policies.reduce((sum, p) => sum + p.premium, 0),
        policyCount: c.policies.length,
      }))
      .sort((a, b) => b.totalPremium - a.totalPremium)
      .slice(0, 10);

    return {
      totalClients,
      totalPolicies,
      totalPremium,
      avgPoliciesPerClient: totalClients > 0 ? totalPolicies / totalClients : 0,
      recentAnalyses,
      carrierBreakdown,
      lobBreakdown,
      topClients,
    };
  }),
});
