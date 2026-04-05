import { router } from "./trpc";
import { organizationRouter } from "./routers/organization";
import { dataSourceRouter } from "./routers/data-source";
import { analysisRouter } from "./routers/analysis";
import { clientRouter } from "./routers/client";
import { apiKeyRouter } from "./routers/api-key";

export const appRouter = router({
  organization: organizationRouter,
  dataSource: dataSourceRouter,
  analysis: analysisRouter,
  client: clientRouter,
  apiKey: apiKeyRouter,
});

export type AppRouter = typeof appRouter;
