import { NextRequest, NextResponse } from 'next/server';
import { Readable } from 'node:stream';
import { createReadStream } from 'node:fs';
import { mkdtemp, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import youtubedl from 'youtube-dl-exec';
import ffmpegPath from 'ffmpeg-static';
import { extract, mediaRequestHeaders, validatePublicUrl } from '@/lib/media';

export const runtime = 'nodejs';
export const maxDuration = 60;
const execFileAsync = promisify(execFile);

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get('url') ?? '';
  const format = request.nextUrl.searchParams.get('format') ?? '';
  let tempDir = '';
  try {
    validatePublicUrl(raw);
    if (!/^[A-Za-z0-9_.-]{1,80}$/.test(format)) return NextResponse.json({ error: 'Choose an available quality before downloading.' }, { status: 400 });
    const data = await extract(raw);
    const selected = (data.formats ?? []).find((item: any) => String(item.format_id) === format && item.vcodec && item.vcodec !== 'none');
    if (!selected) return NextResponse.json({ error: 'That quality is no longer available. Preview the link again and choose another.' }, { status: 422 });
    const name = (data.title || 'radiance-video').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim().slice(0, 100) || 'radiance-video';

    // Progressive files can be streamed directly. Adaptive streams (common on
    // YouTube) need their separate audio track merged before they reach the user.
    if (selected.acodec && selected.acodec !== 'none') {
      const upstream = await fetch(selected.url, { headers: mediaRequestHeaders(selected.http_headers, request.headers.get('range')), redirect: 'follow', signal: AbortSignal.timeout(45000) });
      if (!upstream.ok || !upstream.body) return NextResponse.json({ error: 'The video host could not serve this file. Please retry or choose another quality.' }, { status: 502 });
      const headers = new Headers({ 'Content-Type': selected.ext === 'webm' ? 'video/webm' : 'video/mp4', 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(`${name}.${selected.ext || 'mp4'}`)}`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
      for (const key of ['content-length', 'content-range', 'accept-ranges']) { const value = upstream.headers.get(key); if (value) headers.set(key, value); }
      return new NextResponse(upstream.body, { status: upstream.status, headers });
    }

    if (!ffmpegPath) return NextResponse.json({ error: 'This quality needs audio merging, which is unavailable on this server.' }, { status: 503 });
    tempDir = await mkdtemp(join(tmpdir(), 'radiance-'));
    const outputId = randomUUID();
    const outputTemplate = join(tempDir, `${outputId}.%(ext)s`);
    await youtubedl.exec(raw, {
      format: `${format}+bestaudio/${format}`,
      output: outputTemplate,
      mergeOutputFormat: 'mp4',
      ffmpegLocation: ffmpegPath,
      noPlaylist: true,
      noWarnings: true,
      noProgress: true,
      socketTimeout: 25,
    }, { timeout: 55_000 });
    const artifacts = await readdir(tempDir);
    let outputName = artifacts.find((file) => file === `${outputId}.mp4` || file === `${outputId}.mkv` || file === `${outputId}.webm`);
    if (!outputName) {
      const videoName = artifacts.find((file) => file.includes(`.f${format}.`) && /\.(mp4|mkv|webm|ts)$/i.test(file));
      const audioName = artifacts.find((file) => file !== videoName && /\.(m4a|webm|opus|aac)$/i.test(file) && !/\.part/i.test(file));
      if (!videoName || !audioName || !ffmpegPath) throw new Error('The media host did not finish preparing the audio and video streams.');
      outputName = `${outputId}.mp4`;
      await execFileAsync(ffmpegPath, ['-i', join(tempDir, videoName), '-i', join(tempDir, audioName), '-c', 'copy', '-movflags', '+faststart', '-y', join(tempDir, outputName)], { timeout: 45_000, maxBuffer: 4 * 1024 * 1024 });
    }
    const output = join(tempDir, outputName);
    const fileStat = await stat(output);
    const stream = createReadStream(output);
    stream.on('close', () => { void rm(tempDir, { recursive: true, force: true }); });
    const headers = new Headers({ 'Content-Type': 'video/mp4', 'Content-Length': String(fileStat.size), 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(`${name}.mp4`)}`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    return new NextResponse(Readable.toWeb(stream) as ReadableStream, { headers });
  } catch (error) {
    console.error('Radiance download failed:', error);
    if (tempDir) await rm(tempDir, { recursive: true, force: true }).catch(() => undefined);
    const message = error instanceof Error ? error.message : 'This download could not be started.';
    if (/blocking requests from the server/i.test(message)) return NextResponse.json({ error: message }, { status: 503 });
    if (/requires access|sign[- ]?in|members only|authentication required|age.?restricted/i.test(message)) return NextResponse.json({ error: message }, { status: 400 });
    if (/timed out|timeout|network|connection/i.test(message)) return NextResponse.json({ error: 'The video host did not respond in time. Please try again.' }, { status: 504 });
    return NextResponse.json({ error: 'We could not prepare this file. Check that the link is public and try again.' }, { status: 502 });
  }
}
