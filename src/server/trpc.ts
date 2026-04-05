import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";

export type Context = {
  db: typeof db;
  userId: string | null;
  orgId: string | null;
};

export async function createContext(): Promise<Context> {
  const { userId, orgId } = await auth();
  return {
    db,
    userId,
    orgId,
  };
}

const t = initTRPC.context<Context>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;

// Middleware that ensures user is authenticated
const enforceAuth = t.middleware(({ ctx, next }) => {
  if (!ctx.userId) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Not authenticated" });
  }
  return next({
    ctx: {
      ...ctx,
      userId: ctx.userId,
    },
  });
});

// Middleware that ensures user has an org
const enforceOrg = t.middleware(({ ctx, next }) => {
  if (!ctx.userId) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Not authenticated" });
  }
  if (!ctx.orgId) {
    throw new TRPCError({ code: "FORBIDDEN", message: "No organization selected" });
  }
  return next({
    ctx: {
      ...ctx,
      userId: ctx.userId,
      orgId: ctx.orgId,
    },
  });
});

export const protectedProcedure = t.procedure.use(enforceAuth);
export const orgProcedure = t.procedure.use(enforceOrg);
