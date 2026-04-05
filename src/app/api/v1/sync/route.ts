import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { validateApiKey } from "@/lib/api-auth";
import { mapLineOfBusiness, mapPolicyStatus } from "@/lib/csv-parser";

interface SyncClient {
  externalId: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  clientSince?: string;
  policies?: SyncPolicy[];
}

interface SyncPolicy {
  externalId: string;
  policyNumber?: string;
  lineOfBusiness: string;
  carrier: string;
  premium: number;
  effectiveDate: string;
  expirationDate: string;
  status?: string;
  coverages?: Record<string, unknown>[];
}

export async function POST(request: NextRequest) {
  const auth = await validateApiKey(request);
  if (!auth) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { clients: SyncClient[] };
    if (!body.clients || !Array.isArray(body.clients)) {
      return Response.json(
        { error: "Invalid payload. Expected { clients: [...] }" },
        { status: 400 }
      );
    }

    // Get or create API data source
    let dataSource = await db.dataSource.findFirst({
      where: { orgId: auth.orgId, type: "API_SYNC" },
    });

    if (!dataSource) {
      dataSource = await db.dataSource.create({
        data: {
          orgId: auth.orgId,
          type: "API_SYNC",
          name: "API Integration",
          status: "ACTIVE",
        },
      });
    }

    let clientsUpserted = 0;
    let policiesUpserted = 0;

    for (const clientData of body.clients) {
      if (!clientData.externalId || !clientData.name) continue;

      // Upsert client
      const client = await db.client.upsert({
        where: {
          orgId_dataSourceId_externalId: {
            orgId: auth.orgId,
            dataSourceId: dataSource.id,
            externalId: clientData.externalId,
          },
        },
        create: {
          orgId: auth.orgId,
          dataSourceId: dataSource.id,
          externalId: clientData.externalId,
          name: clientData.name,
          email: clientData.email ?? null,
          phone: clientData.phone ?? null,
          address: clientData.address ?? null,
          city: clientData.city ?? null,
          state: clientData.state ?? null,
          zip: clientData.zip ?? null,
          clientSince: clientData.clientSince ? new Date(clientData.clientSince) : null,
        },
        update: {
          name: clientData.name,
          email: clientData.email ?? undefined,
          phone: clientData.phone ?? undefined,
          address: clientData.address ?? undefined,
          city: clientData.city ?? undefined,
          state: clientData.state ?? undefined,
          zip: clientData.zip ?? undefined,
        },
      });
      clientsUpserted++;

      // Upsert policies
      for (const policyData of clientData.policies ?? []) {
        if (!policyData.externalId) continue;

        await db.policy.upsert({
          where: {
            orgId_dataSourceId_externalId: {
              orgId: auth.orgId,
              dataSourceId: dataSource.id,
              externalId: policyData.externalId,
            },
          },
          create: {
            orgId: auth.orgId,
            clientId: client.id,
            dataSourceId: dataSource.id,
            externalId: policyData.externalId,
            policyNumber: policyData.policyNumber ?? null,
            lineOfBusiness: mapLineOfBusiness(policyData.lineOfBusiness) as never,
            carrier: policyData.carrier,
            premium: policyData.premium,
            effectiveDate: new Date(policyData.effectiveDate),
            expirationDate: new Date(policyData.expirationDate),
            status: mapPolicyStatus(policyData.status ?? "Active") as never,
            coverages: policyData.coverages ?? [],
          },
          update: {
            policyNumber: policyData.policyNumber ?? undefined,
            lineOfBusiness: mapLineOfBusiness(policyData.lineOfBusiness) as never,
            carrier: policyData.carrier,
            premium: policyData.premium,
            effectiveDate: new Date(policyData.effectiveDate),
            expirationDate: new Date(policyData.expirationDate),
            status: mapPolicyStatus(policyData.status ?? "Active") as never,
            coverages: policyData.coverages ?? undefined,
          },
        });
        policiesUpserted++;
      }
    }

    // Update sync timestamp
    await db.dataSource.update({
      where: { id: dataSource.id },
      data: { lastSyncAt: new Date() },
    });

    return Response.json({
      success: true,
      clientsUpserted,
      policiesUpserted,
      syncedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Sync error:", error);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
