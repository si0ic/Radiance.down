import { NextRequest, NextResponse } from 'next/server';
import { extract, progressiveFormats, validatePublicUrl } from '@/lib/media';
export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get('url') ?? '';
  try {
    validatePublicUrl(raw);
    const info = await extract(raw);
    const formats = progressiveFormats(info);
    if (!formats.length) return NextResponse.json({ error: 'This video has no compatible downloadable format available.' }, { status: 422 });
    return NextResponse.json({
      title: info.title || 'Untitled video', thumbnail: info.thumbnail || null,
      duration: info.duration ?? null, uploader: info.uploader || info.channel || null,
      platform: info.extractor_key || null,
      formats: formats.map((format: any) => ({ id: String(format.format_id), ext: format.ext, height: format.height ?? null, hasAudio: Boolean(format.acodec && format.acodec !== 'none'), label: format.height ? `${format.height}p` : format.format_note || format.ext.toUpperCase(), filesize: format.filesize ?? format.filesize_approx ?? null })),
      previewFormat: String(formats[0].format_id)
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'This video could not be read.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
