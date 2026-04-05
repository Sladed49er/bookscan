import Papa from "papaparse";

export interface ColumnMapping {
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  clientAddress?: string;
  clientCity?: string;
  clientState?: string;
  clientZip?: string;
  clientSince?: string;
  clientExternalId?: string;
  policyNumber?: string;
  lineOfBusiness?: string;
  carrier?: string;
  premium?: string;
  effectiveDate?: string;
  expirationDate?: string;
  policyStatus?: string;
  coverages?: string;
}

export type ColumnGuess = {
  csvColumn: string;
  mappedTo: keyof ColumnMapping | null;
  confidence: number;
  sampleValues: string[];
};

const COLUMN_PATTERNS: Record<keyof ColumnMapping, RegExp[]> = {
  clientName: [/^(client|insured|customer|policyholder|named.?insured|full.?name|name)$/i],
  clientEmail: [/^(email|e.?mail|email.?address)$/i],
  clientPhone: [/^(phone|telephone|mobile|cell|contact.?number)$/i],
  clientAddress: [/^(address|street|street.?address|mailing.?address|addr)$/i],
  clientCity: [/^(city|town|municipality)$/i],
  clientState: [/^(state|province|st)$/i],
  clientZip: [/^(zip|zip.?code|postal|postal.?code)$/i],
  clientSince: [/^(client.?since|inception|start.?date|orig|original.?date|customer.?since)$/i],
  clientExternalId: [/^(client.?id|customer.?id|insured.?id|external.?id|id)$/i],
  policyNumber: [/^(policy.?number|policy.?no|policy.?#|pol.?num|policy)$/i],
  lineOfBusiness: [/^(line.?of.?business|lob|coverage.?type|product|product.?type|type)$/i],
  carrier: [/^(carrier|company|insurer|insurance.?company|underwriter|market)$/i],
  premium: [/^(premium|annual.?premium|written.?premium|total.?premium|prem)$/i],
  effectiveDate: [/^(effective|effective.?date|eff.?date|inception.?date|start)$/i],
  expirationDate: [/^(expiration|expiration.?date|exp.?date|renewal|renewal.?date|end)$/i],
  policyStatus: [/^(status|policy.?status|state|active)$/i],
  coverages: [/^(coverages|coverage.?detail|limits|coverage)$/i],
};

/**
 * Parse CSV text and return headers + rows.
 */
export function parseCSV(csvText: string): { headers: string[]; rows: Record<string, string>[] } {
  const result = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  return {
    headers: result.meta.fields ?? [],
    rows: result.data,
  };
}

/**
 * Auto-detect column mapping by matching CSV header names to known patterns.
 */
export function guessColumnMapping(
  headers: string[],
  sampleRows: Record<string, string>[]
): ColumnGuess[] {
  const guesses: ColumnGuess[] = [];

  for (const header of headers) {
    const normalized = header.replace(/[_\-\s]+/g, " ").trim();
    let bestMatch: keyof ColumnMapping | null = null;
    let bestConfidence = 0;

    for (const [field, patterns] of Object.entries(COLUMN_PATTERNS) as [
      keyof ColumnMapping,
      RegExp[],
    ][]) {
      for (const pattern of patterns) {
        if (pattern.test(normalized)) {
          const confidence = 0.9;
          if (confidence > bestConfidence) {
            bestConfidence = confidence;
            bestMatch = field;
          }
        }
      }
    }

    // Fallback: check sample values for hints
    if (!bestMatch && sampleRows.length > 0) {
      const samples = sampleRows.slice(0, 5).map((r) => r[header] ?? "");
      // Check if values look like emails
      if (samples.some((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s))) {
        bestMatch = "clientEmail";
        bestConfidence = 0.7;
      }
      // Check if values look like phone numbers
      else if (samples.some((s) => /^\(?[\d]{3}\)?[\s\-.]?[\d]{3}[\s\-.]?[\d]{4}$/.test(s))) {
        bestMatch = "clientPhone";
        bestConfidence = 0.7;
      }
      // Check if values look like dates
      else if (samples.some((s) => /^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(s))) {
        if (!guesses.some((g) => g.mappedTo === "effectiveDate")) {
          bestMatch = "effectiveDate";
          bestConfidence = 0.5;
        }
      }
      // Check if values look like currency/numbers
      else if (samples.some((s) => /^\$?[\d,]+\.?\d{0,2}$/.test(s))) {
        bestMatch = "premium";
        bestConfidence = 0.5;
      }
    }

    guesses.push({
      csvColumn: header,
      mappedTo: bestMatch,
      confidence: bestConfidence,
      sampleValues: sampleRows.slice(0, 3).map((r) => r[header] ?? ""),
    });
  }

  return guesses;
}

/**
 * Map a line-of-business string to the enum value.
 */
export function mapLineOfBusiness(value: string): string {
  const normalized = value.toUpperCase().replace(/[\s\-_]+/g, "_");
  const lobMap: Record<string, string> = {
    AUTO: "PERSONAL_AUTO",
    PERSONAL_AUTO: "PERSONAL_AUTO",
    "PERSONAL AUTO": "PERSONAL_AUTO",
    HOME: "HOMEOWNERS",
    HOMEOWNERS: "HOMEOWNERS",
    HOMEOWNER: "HOMEOWNERS",
    HO: "HOMEOWNERS",
    RENTERS: "RENTERS",
    RENTER: "RENTERS",
    UMBRELLA: "UMBRELLA",
    LIFE: "LIFE",
    HEALTH: "HEALTH",
    DISABILITY: "DISABILITY",
    COMMERCIAL_AUTO: "COMMERCIAL_AUTO",
    "COMMERCIAL AUTO": "COMMERCIAL_AUTO",
    COMMERCIAL_PROPERTY: "COMMERCIAL_PROPERTY",
    "COMMERCIAL PROPERTY": "COMMERCIAL_PROPERTY",
    GENERAL_LIABILITY: "GENERAL_LIABILITY",
    GL: "GENERAL_LIABILITY",
    WORKERS_COMP: "WORKERS_COMP",
    "WORKERS COMP": "WORKERS_COMP",
    WC: "WORKERS_COMP",
    PROFESSIONAL_LIABILITY: "PROFESSIONAL_LIABILITY",
    "E&O": "PROFESSIONAL_LIABILITY",
    BOP: "BOP",
    CYBER: "CYBER",
    EPLI: "EPLI",
    FLOOD: "FLOOD",
    BOAT: "BOAT",
    MOTORCYCLE: "MOTORCYCLE",
    RV: "RV",
  };

  return lobMap[normalized] ?? "OTHER";
}

/**
 * Map a policy status string to the enum value.
 */
export function mapPolicyStatus(value: string): string {
  const normalized = value.toUpperCase().trim();
  if (["ACTIVE", "IN FORCE", "INFORCE", "CURRENT"].includes(normalized)) return "ACTIVE";
  if (["EXPIRED", "LAPSED"].includes(normalized)) return "EXPIRED";
  if (["CANCELLED", "CANCELED", "VOID"].includes(normalized)) return "CANCELLED";
  return "ACTIVE";
}
