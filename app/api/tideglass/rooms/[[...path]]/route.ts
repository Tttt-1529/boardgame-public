import { env } from 'cloudflare:workers';
import { TideglassD1, handleTideglass } from '../../../../../server/tideglass-api.mjs';

async function handler(request: Request) {
  const db = (env as unknown as { DB?: D1Database }).DB;
  if (!db) return Response.json({ error: '潮港牌桌暂不可用。' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  return handleTideglass(request, new TideglassD1(db));
}

export const GET = handler;
export const POST = handler;
