/**
 * Shared integration payload types for cross-app communication.
 */

/** Contact sync payload sent to AgencyMail */
export interface ContactSyncPayload {
  externalId: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  policyType?: string;
  carrier?: string;
  renewalDate?: string;
  agentName?: string;
  tags?: string[];
  source: string;
  metadata?: Record<string, unknown>;
}

/** Response from AgencyMail contact sync */
export interface AgencyMailSyncResponse {
  success: boolean;
  created: number;
  updated: number;
  errors: number;
  total: number;
}

/** Cross-sell insight from BookScan analysis */
export interface CrossSellInsight {
  clientId: string;
  opportunityType: string;
  description: string;
  estimatedPremium: number | null;
  estimatedCommission: number | null;
  priority: "HIGH" | "MEDIUM" | "LOW";
}
