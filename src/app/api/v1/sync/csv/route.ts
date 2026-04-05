import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { validateApiKey } from "@/lib/api-auth";
import { parseCSV, guessColumnMapping, mapLineOfBusiness, mapPolicyStatus } from "@/lib/csv-parser";
import type { ColumnMapping } from "@/lib/csv-parser";

export async function POST(request: NextRequest) {
  const auth = await validateApiKey(request);
  if (!auth) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const mappingJson = formData.get("columnMapping") as string | null;

    if (!file) {
      return Response.json(
        { error: "No file provided. Send as multipart/form-data with a 'file' field." },
        { status: 400 }
      );
    }

    const csvText = await file.text();
    const { headers, rows } = parseCSV(csvText);

    // Use provided mapping or auto-detect
    let fieldToColumn: ColumnMapping;
    if (mappingJson) {
      const inverted = JSON.parse(mappingJson) as Record<string, string | null>;
      fieldToColumn = {};
      for (const [csvCol, field] of Object.entries(inverted)) {
        if (field) {
          (fieldToColumn as Record<string, string>)[field] = csvCol;
        }
      }
    } else {
      const guesses = guessColumnMapping(headers, rows.slice(0, 10));
      fieldToColumn = {};
      for (const guess of guesses) {
        if (guess.mappedTo && guess.confidence >= 0.5) {
          (fieldToColumn as Record<string, string>)[guess.mappedTo] = guess.csvColumn;
        }
      }
    }

    // Create data source
    const dataSource = await db.dataSource.create({
      data: {
        orgId: auth.orgId,
        type: "CSV_UPLOAD",
        name: file.name || "API CSV Upload",
        status: "ACTIVE",
        columnMapping: fieldToColumn,
        lastSyncAt: new Date(),
      },
    });

    // Import data (similar to the tRPC importCSV logic)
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
      const policyNumber = fieldToColumn.policyNumber && row[fieldToColumn.policyNumber];
      const carrier = fieldToColumn.carrier && row[fieldToColumn.carrier];
      if (policyNumber || carrier) {
        clientMap.get(clientKey)!.policies.push(row);
      }
    }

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

      const client = await db.client.create({
        data: {
          orgId: auth.orgId,
          dataSourceId: dataSource.id,
          externalId: getValue("clientExternalId") || clientKey,
          name: getValue("clientName") || "Unknown Client",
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
        const premium = premiumRaw ? parseFloat(premiumRaw.replace(/[$,]/g, "")) || 0 : 0;

        const effDateRaw = getVal("effectiveDate");
        const expDateRaw = getVal("expirationDate");
        const effectiveDate = effDateRaw ? new Date(effDateRaw) : new Date();
        const expirationDate = expDateRaw
          ? new Date(expDateRaw)
          : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

        const lobRaw = getVal("lineOfBusiness") || "OTHER";
        const statusRaw = getVal("policyStatus") || "ACTIVE";

        await db.policy.create({
          data: {
            orgId: auth.orgId,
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

    return Response.json({
      success: true,
      dataSourceId: dataSource.id,
      clientsImported: clientCount,
      policiesImported: policyCount,
    });
  } catch (error) {
    console.error("CSV sync error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
