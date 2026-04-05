import { z } from "zod";
import { router, orgProcedure } from "../trpc";
import { generateApiKey, hashApiKey } from "@/lib/api-key";

export const apiKeyRouter = router({
  /** List API keys for the org (showing only prefix, not the full key). */
  list: orgProcedure.query(async ({ ctx }) => {
    const org = await ctx.db.organization.findFirst({
      where: { clerkOrgId: ctx.orgId },
    });
    if (!org) return [];

    return ctx.db.apiKey.findMany({
      where: { orgId: org.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        prefix: true,
        lastUsedAt: true,
        createdAt: true,
      },
    });
  }),

  /** Generate a new API key. Returns the plaintext key (only shown once). */
  create: orgProcedure
    .input(z.object({ name: z.string().min(1).max(100) }))
    .mutation(async ({ ctx, input }) => {
      const org = await ctx.db.organization.findFirst({
        where: { clerkOrgId: ctx.orgId },
      });
      if (!org) throw new Error("Organization not found");

      const { plaintext, hash, prefix } = generateApiKey();

      await ctx.db.apiKey.create({
        data: {
          orgId: org.id,
          name: input.name,
          keyHash: hash,
          prefix,
        },
      });

      return { key: plaintext, prefix };
    }),

  /** Revoke an API key. */
  revoke: orgProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const org = await ctx.db.organization.findFirst({
        where: { clerkOrgId: ctx.orgId },
      });
      if (!org) throw new Error("Organization not found");

      await ctx.db.apiKey.delete({
        where: { id: input.id, orgId: org.id },
      });
      return { success: true };
    }),

  /** Validate an API key and return the org. Used internally. */
  validate: orgProcedure
    .input(z.object({ key: z.string() }))
    .query(async ({ ctx, input }) => {
      const hash = hashApiKey(input.key);
      const apiKey = await ctx.db.apiKey.findUnique({
        where: { keyHash: hash },
        include: { organization: true },
      });
      if (!apiKey) return null;

      // Update last used
      await ctx.db.apiKey.update({
        where: { id: apiKey.id },
        data: { lastUsedAt: new Date() },
      });

      return apiKey.organization;
    }),
});
