import { router, orgProcedure } from "../trpc";
import { testAgencyMailConnection } from "@/lib/integrations/agencymail";
import { getIntegrationConfig } from "@/lib/integrations/config";

export const integrationsRouter = router({
  /** Get current integration status */
  status: orgProcedure.query(async () => {
    const config = getIntegrationConfig();
    return {
      agencymail: {
        configured: !!(config.agencymail?.apiUrl && config.agencymail?.apiKey),
        enabled: config.agencymail?.enabled ?? false,
        autoPushInsights: config.agencymail?.autoPushInsights ?? false,
      },
    };
  }),

  /** Test AgencyMail connection */
  testAgencyMail: orgProcedure.mutation(async () => {
    const config = getIntegrationConfig();
    if (!config.agencymail?.apiUrl || !config.agencymail?.apiKey) {
      return {
        ok: false,
        message: "AgencyMail is not configured. Set AGENCYMAIL_API_URL and AGENCYMAIL_API_KEY.",
      };
    }
    return testAgencyMailConnection(config.agencymail.apiUrl, config.agencymail.apiKey);
  }),
});
