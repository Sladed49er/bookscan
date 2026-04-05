import { z } from "zod";
import { router, orgProcedure } from "../trpc";
import { parseCSV, guessColumnMapping, mapLineOfBusiness, mapPolicyStatus } from "@/lib/csv-parser";
import type { ColumnMapping } from "@/lib/csv-parser";

export const dataSourceRouter = router({
  /** List data sources for the org. */
  list: orgProcedure.query(async ({ ctx }) => {
    const org = await ctx.db.organization.findFirst({
      where: { clerkOrgId: ctx.orgId },
    });
    if (!org) return [];

    return ctx.db.dataSource.findMany({
      where: { orgId: org.id },
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { clients: true, policies: true },
        },
      },
    });
  }),

  /** Parse CSV and return column guesses. */
  parseCSV: orgProcedure
    .input(z.object({ csvText: z.string(), name: z.string() }))
    .mutation(async ({ input }) => {
      const { headers, rows } = parseCSV(input.csvText);
      const guesses = guessColumnMapping(headers, rows.slice(0, 10));
      return {
        headers,
        rowCount: rows.length,
        guesses,
        sampleRows: rows.slice(0, 5),
      };
    }),

  /** Import CSV data with confirmed column mapping. */
  importCSV: orgProcedure
    .input(
      z.object({
        name: z.string(),
        csvText: z.string(),
        columnMapping: z.record(z.string().nullable()),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const org = await ctx.db.organization.findFirst({
        where: { clerkOrgId: ctx.orgId },
      });
      if (!org) throw new Error("Organization not found");

      const { rows } = parseCSV(input.csvText);
      const mapping = input.columnMapping as Record<string, string | null>;

      // Invert mapping: our field -> csv column
      const fieldToColumn: ColumnMapping = {};
      for (const [csvCol, field] of Object.entries(mapping)) {
        if (field) {
          (fieldToColumn as Record<string, string>)[field] = csvCol;
        }
      }

      // Create data source
      const dataSource = await ctx.db.dataSource.create({
        data: {
          orgId: org.id,
          type: "CSV_UPLOAD",
          name: input.name,
          status: "ACTIVE",
          columnMapping: fieldToColumn,
          lastSyncAt: new Date(),
        },
      });

      // Group rows by client
      const clientMap = new Map<
        string,
        { clientData: Record<string, string>; policies: Record<string, string>[] }
      >();

      for (const row of rows) {
        const clientName =
          (fieldToColumn.clientName && row[fieldToColumn.clientName]) || "Unknown Client";
        const clientKey =
          (fieldToColumn.clientExternalId && row[fieldToColumn.clientExternalId]) || clientName;

        if (!clientMap.has(clientKey)) {
          clientMap.set(clientKey, { clientData: row, policies: [] });
        }
        // If there's policy data in this row, add it as a policy
        const policyNumber = fieldToColumn.policyNumber && row[fieldToColumn.policyNumber];
        const carrier = fieldToColumn.carrier && row[fieldToColumn.carrier];
        if (policyNumber || carrier) {
          clientMap.get(clientKey)!.policies.push(row);
        }
      }

      // Create clients and policies
      let clientCount = 0;
      let policyCount = 0;

      for (const [clientKey, { clientData, policies }] of clientMap) {
        const getValue = (field: keyof ColumnMapping) =>
          field in fieldToColumn
            ? clientData[(fieldToColumn as Record<string, string>)[field]] || null
            : null;

        const clientSinceRaw = getValue("clientSince");
        let clientSince: Date | null = null;
        if (clientSinceRaw) {
          const parsed = new Date(clientSinceRaw);
          if (!isNaN(parsed.getTime())) clientSince = parsed;
        }

        const client = await ctx.db.client.create({
          data: {
            orgId: org.id,
            dataSourceId: dataSource.id,
            externalId: getValue("clientExternalId") || clientKey,
            name:
              getValue("clientName") || "Unknown Client",
            email: getValue("clientEmail"),
            phone: getValue("clientPhone"),
            address: getValue("clientAddress"),
            city: getValue("clientCity"),
            state: getValue("clientState"),
            zip: getValue("clientZip"),
            clientSince,
          },
        });
        clientCount++;

        for (const policyRow of policies) {
          const getVal = (field: keyof ColumnMapping) =>
            field in fieldToColumn
              ? policyRow[(fieldToColumn as Record<string, string>)[field]] || null
              : null;

          const premiumRaw = getVal("premium");
          const premium = premiumRaw
            ? parseFloat(premiumRaw.replace(/[$,]/g, "")) || 0
            : 0;

          const effDateRaw = getVal("effectiveDate");
          const expDateRaw = getVal("expirationDate");
          const effectiveDate = effDateRaw ? new Date(effDateRaw) : new Date();
          const expirationDate = expDateRaw
            ? new Date(expDateRaw)
            : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

          if (isNaN(effectiveDate.getTime())) effectiveDate.setTime(Date.now());
          if (isNaN(expirationDate.getTime()))
            expirationDate.setTime(Date.now() + 365 * 24 * 60 * 60 * 1000);

          const lobRaw = getVal("lineOfBusiness") || "OTHER";
          const statusRaw = getVal("policyStatus") || "ACTIVE";

          await ctx.db.policy.create({
            data: {
              orgId: org.id,
              clientId: client.id,
              dataSourceId: dataSource.id,
              externalId: getVal("policyNumber") || `${client.id}-${policyCount}`,
              policyNumber: getVal("policyNumber"),
              lineOfBusiness: mapLineOfBusiness(lobRaw) as never,
              carrier: getVal("carrier") || "Unknown Carrier",
              premium,
              effectiveDate,
              expirationDate,
              status: mapPolicyStatus(statusRaw) as never,
            },
          });
          policyCount++;
        }
      }

      return {
        dataSourceId: dataSource.id,
        clientsImported: clientCount,
        policiesImported: policyCount,
      };
    }),

  /** Delete a data source and all its data. */
  delete: orgProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const org = await ctx.db.organization.findFirst({
        where: { clerkOrgId: ctx.orgId },
      });
      if (!org) throw new Error("Organization not found");

      await ctx.db.dataSource.delete({
        where: { id: input.id, orgId: org.id },
      });
      return { success: true };
    }),
});
