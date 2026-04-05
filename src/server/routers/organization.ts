import { z } from "zod";
import { router, orgProcedure, protectedProcedure } from "../trpc";

export const organizationRouter = router({
  /** Get or create the organization for the current Clerk org. */
  getOrCreate: protectedProcedure
    .input(
      z.object({
        clerkOrgId: z.string(),
        name: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.organization.findUnique({
        where: { clerkOrgId: input.clerkOrgId },
      });
      if (existing) return existing;

      return ctx.db.organization.create({
        data: {
          clerkOrgId: input.clerkOrgId,
          name: input.name,
        },
      });
    }),

  /** Get the current org. */
  getCurrent: orgProcedure.query(async ({ ctx }) => {
    return ctx.db.organization.findFirst({
      where: { clerkOrgId: ctx.orgId },
    });
  }),

  /** Update org settings. */
  updateSettings: orgProcedure
    .input(z.object({ settings: z.record(z.unknown()) }))
    .mutation(async ({ ctx, input }) => {
      const org = await ctx.db.organization.findFirst({
        where: { clerkOrgId: ctx.orgId },
      });
      if (!org) throw new Error("Organization not found");

      return ctx.db.organization.update({
        where: { id: org.id },
        data: { settings: input.settings },
      });
    }),
});
