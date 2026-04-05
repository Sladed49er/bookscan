/**
 * Integration configuration for BookScan.
 * Reads from environment variables. All integrations are disabled by default.
 */

export interface IntegrationConfig {
  agencymail?: {
    apiUrl: string;
    apiKey: string;
    enabled: boolean;
    autoPushInsights: boolean;
  };
}

let _config: IntegrationConfig | null = null;

/**
 * Get the current integration configuration from environment variables.
 */
export function getIntegrationConfig(): IntegrationConfig {
  if (_config) return _config;

  _config = {
    agencymail: {
      apiUrl: process.env.AGENCYMAIL_API_URL || "",
      apiKey: process.env.AGENCYMAIL_API_KEY || "",
      enabled: !!(process.env.AGENCYMAIL_API_URL && process.env.AGENCYMAIL_API_KEY),
      autoPushInsights: process.env.AGENCYMAIL_AUTO_PUSH_INSIGHTS === "true",
    },
  };

  return _config;
}

/**
 * Check if a specific integration is enabled and configured.
 */
export function isIntegrationEnabled(name: keyof IntegrationConfig): boolean {
  const config = getIntegrationConfig();
  return config[name]?.enabled ?? false;
}
