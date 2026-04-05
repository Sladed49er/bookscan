import { db } from "@/lib/db";

export async function POST(request: Request) {
  const body = await request.json();
  const eventType = body.type as string;

  try {
    if (eventType === "organization.created" || eventType === "organization.updated") {
      const orgData = body.data;
      await db.organization.upsert({
        where: { clerkOrgId: orgData.id },
        create: {
          clerkOrgId: orgData.id,
          name: orgData.name,
        },
        update: {
          name: orgData.name,
        },
      });
    }

    if (eventType === "user.created" || eventType === "user.updated") {
      const userData = body.data;
      const email =
        userData.email_addresses?.[0]?.email_address ?? "";
      const name =
        [userData.first_name, userData.last_name].filter(Boolean).join(" ") || email;

      // Only sync if user has an org membership
      if (userData.organization_memberships?.length > 0) {
        for (const membership of userData.organization_memberships) {
          const org = await db.organization.findUnique({
            where: { clerkOrgId: membership.organization.id },
          });
          if (org) {
            await db.user.upsert({
              where: { clerkUserId: userData.id },
              create: {
                clerkUserId: userData.id,
                orgId: org.id,
                email,
                name,
                role: membership.role === "admin" ? "ADMIN" : "MEMBER",
              },
              update: {
                email,
                name,
              },
            });
          }
        }
      }
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return Response.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
