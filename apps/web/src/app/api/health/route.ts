import { prisma } from "@istanbul-guide/db";

// Pinged daily by .github/workflows/keep-alive.yml. The query is the point:
// a Supabase free-tier project is paused after about 7 days without database
// activity, which takes every database-backed page down.
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ db: "ok" });
  } catch {
    return Response.json({ db: "unreachable" }, { status: 503 });
  }
}
