import { router } from "./trpc";
import { organizationRouter } from "./routers/organization";
import { dataSourceRouter } from "./routers/data-source";
import { analysisRouter } from "./routers/analysis";
import { clientRouter } from "./routers/client";
import { apiKeyRouter } from "./routers/api-key";
import { integrationsRouter } from "./routers/integrations";

export const appRouter = router({
  organization: organizationRouter,
  dataSource: dataSourceRouter,
  analysis: analysisRouter,
  client: clientRouter,
  apiKey: apiKeyRouter,
  integrations: integrationsRouter,
});

export type AppRouter = typeof appRouter;
