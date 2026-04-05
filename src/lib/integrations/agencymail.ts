/**
 * BookScan -> AgencyMail integration.
 * After analysis completes, push high-priority cross-sell insights to AgencyMail
 * so they can trigger targeted campaigns based on tags.
 */

import { db } from "@/lib/db";
import { getIntegrationConfig } from "./config";
import type { ContactSyncPayload, AgencyMailSyncResponse, CrossSellInsight } from "./types";

/**
 * Push cross-sell insights from a completed analysis to AgencyMail.
 * For each HIGH-priority cross-sell insight, syncs the client as a contact
 * with tags that AgencyMail can use to trigger sequences.
 *
 * Fails silently so analysis completion is never blocked.
 */
export async function pushCrossSellInsightsToAgencyMail(
  analysisId: string
): Promise<AgencyMailSyncResponse | null> {
  const config = getIntegrationConfig();

  if (!config.agencymail?.enabled || !config.agencymail.autoPushInsights) {
    return null;
  }

  const { apiUrl, apiKey } = config.agencymail;

  try {
    // Fetch HIGH-priority cross-sell insights with their client data
    const insights = await db.crossSellInsight.findMany({
      where: {
        analysisId,
        priority: "HIGH",
      },
      include: {
        client: {
          select: {
            id: true,
            externalId: true,
            name: true,
            email: true,
            phone: true,
            address: true,
            city: true,
            state: true,
            zip: true,
          },
        },
      },
    });

    if (insights.length === 0) {
      console.log("[Integration] No HIGH-priority cross-sell insights to push to AgencyMail");
      return null;
    }

    // Group insights by client to avoid duplicate contact syncs
    const clientInsights = new Map<string, { client: typeof insights[0]["client"]; opportunities: string[] }>();

    for (const insight of insights) {
      const existing = clientInsights.get(insight.clientId);
      const tag = `cross-sell-${insight.opportunityType.toLowerCase().replace(/\s+/g, "-")}`;

      if (existing) {
        existing.opportunities.push(tag);
      } else {
        clientInsights.set(insight.clientId, {
          client: insight.client,
          opportunities: [tag],
        });
      }
    }

    // Build contacts payload
    const contacts: ContactSyncPayload[] = [];

    for (const [clientId, { client, opportunities }] of clientInsights) {
      // Split name into first/last
      const nameParts = (client.name || "Unknown").split(" ");
      const firstName = nameParts[0] || "Unknown";
      const lastName = nameParts.slice(1).join(" ") || "";

      contacts.push({
        externalId: `bookscan_${client.externalId || clientId}`,
        firstName,
        lastName,
        email: client.email ?? undefined,
        phone: client.phone ?? undefined,
        address: client.address ?? undefined,
        city: client.city ?? undefined,
        state: client.state ?? undefined,
        zip: client.zip ?? undefined,
        tags: [...opportunities, "bookscan-high-priority", "bookscan-cross-sell"],
        source: "BookScan",
        metadata: {
          analysisId,
          crossSellTypes: opportunities,
        },
      });
    }

    const response = await fetch(`${apiUrl}/api/v1/contacts/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ contacts }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "unknown");
      console.error(
        `[Integration] AgencyMail insight push failed (${response.status}): ${errorText.substring(0, 200)}`
      );
      return null;
    }

    const result = (await response.json()) as AgencyMailSyncResponse;
    console.log(
      `[Integration] AgencyMail insight push success: ${contacts.length} contacts synced (created=${result.created} updated=${result.updated})`
    );
    return result;
  } catch (error) {
    console.error("[Integration] AgencyMail insight push error:", error);
    return null;
  }
}

/**
 * Test the AgencyMail connection by hitting the status endpoint.
 */
export async function testAgencyMailConnection(
  apiUrl: string,
  apiKey: string
): Promise<{ ok: boolean; message: string }> {
  try {
    const response = await fetch(`${apiUrl}/api/v1/status`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(5_000),
    });

    if (response.ok) {
      return { ok: true, message: "Connected successfully" };
    }
    return { ok: false, message: `HTTP ${response.status}: ${response.statusText}` };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Connection failed",
    };
  }
}
