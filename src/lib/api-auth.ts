import { db } from "@/lib/db";
import { hashApiKey } from "@/lib/api-key";

/**
 * Validate an API key from the Authorization header and return the org.
 */
export async function validateApiKey(
  request: Request
): Promise<{ orgId: string } | null> {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const key = authHeader.slice(7);
  if (!key.startsWith("bks_")) return null;

  const hash = hashApiKey(key);
  const apiKey = await db.apiKey.findUnique({
    where: { keyHash: hash },
    include: { organization: true },
  });

  if (!apiKey) return null;

  // Update last used timestamp
  await db.apiKey.update({
    where: { id: apiKey.id },
    data: { lastUsedAt: new Date() },
  });

  return { orgId: apiKey.organization.id };
}
