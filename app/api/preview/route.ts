import { NextRequest, NextResponse } from 'next/server';
import { extract, mediaRequestHeaders, validatePublicUrl } from '@/lib/media';
export const runtime = 'nodejs';
export const maxDuration = 60;
export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get('url') ?? '';
  const format = request.nextUrl.searchParams.get('format') ?? '';
  try {
    validatePublicUrl(raw);
    if (!/^[A-Za-z0-9_.-]{1,80}$/.test(format)) return NextResponse.json({ error: 'Choose an available quality.' }, { status: 400 });
    const data = await extract(raw, format);
    const selected = data.requested_formats?.[0] ?? data;
    const upstream = await fetch(selected.url, { headers: mediaRequestHeaders(selected.http_headers, request.headers.get('range')), redirect: 'follow', signal: AbortSignal.timeout(45000) });
    if (!upstream.ok || !upstream.body) return NextResponse.json({ error: 'Preview is unavailable for this video.' }, { status: 502 });
    const headers = new Headers({ 'Content-Type': selected.ext === 'webm' ? 'video/webm' : 'video/mp4', 'Cache-Control': 'private, no-store', 'Accept-Ranges': 'bytes' });
    for (const key of ['content-length', 'content-range', 'accept-ranges']) { const value = upstream.headers.get(key); if (value) headers.set(key, value); }
    return new NextResponse(upstream.body, { status: upstream.status, headers });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Preview is unavailable.' }, { status: 400 });
  }
}
