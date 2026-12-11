import { handleClerkWebhook } from "@/lib/webhooks/clerk";

// Route publique (le middleware ne la protège pas) : elle se protège par la signature Clerk.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  return handleClerkWebhook(req);
}
