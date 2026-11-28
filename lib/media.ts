import youtubedl from 'youtube-dl-exec';

const allowedHosts = [
  'youtube.com', 'youtu.be', 'instagram.com', 'pinterest.com', 'pin.it',
  'facebook.com', 'fb.watch', 'tiktok.com', 'tiktokcdn.com', 'twitter.com', 'x.com',
  'vimeo.com', 'reddit.com', 'redd.it', 'twitch.tv', 'soundcloud.com', 'dailymotion.com'
];

export function validatePublicUrl(raw: string): URL {
  let url: URL;
  try { url = new URL(raw); } catch { throw new Error('Paste a complete video link to continue.'); }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Only public web links can be used.');
  if (url.username || url.password) throw new Error('Links with embedded sign-in details are not supported.');
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host === '::1' || /^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host) || /^169\.254\./.test(host)) {
    throw new Error('This link is not available as a public video.');
  }
  if (!allowedHosts.some((domain) => host === domain || host.endsWith(`.${domain}`))) {
    throw new Error('This platform is not supported yet. Try a public link from Instagram, YouTube, Pinterest, Facebook, TikTok, X, Vimeo, Reddit or another supported service.');
  }
  return url;
}

export async function extract(raw: string, format?: string) {
  const url = validatePublicUrl(raw);
  try {
    const data = await youtubedl(url.toString(), {
      dumpSingleJson: true, noWarnings: true, noPlaylist: true,
      socketTimeout: 20, ...(format ? { format } : {})
    }) as Record<string, any>;
    return data;
  } catch (error) {
    const detail = error instanceof Error ? error.message : '';
    // YouTube commonly serves a bot-check page to cloud server IPs. That is
    // different from a private video, so don't tell users their link is private.
    if (/not a bot|verify.*(human|robot)|confirm.*(automated|bot)|unusual traffic|captcha|temporarily blocked|rate.?limit|too many requests|\b429\b|po.?token/i.test(detail)) {
      throw new Error('This platform is blocking requests from the server. The link may still be public. Try another public link or retry later.');
    }
    if (/private|members only|login required|sign in required|authentication required|age.?restricted/i.test(detail)) {
      throw new Error('This video requires access or a sign-in. Radiance.down can only read videos the host makes publicly available.');
    }
    if (/unsupported url|no suitable extractor|not a valid url/i.test(detail)) throw new Error('This link could not be recognized as a supported video.');
    if (/unavailable|deleted|removed|not available|404|410/i.test(detail)) throw new Error('This video is unavailable or may have been removed.');
    if (/timed out|timeout|network|connection/i.test(detail)) throw new Error('The video host did not respond. Please try again in a moment.');
    throw new Error('We could not read this video. Check that the link is public and try again.');
  }
}

export function progressiveFormats(info: Record<string, any>) {
  // Prefer muxed MP4 when a quality exists in both muxed and adaptive forms.
  // Otherwise the download route merges separate audio and video tracks.
  const candidates = (info.formats ?? []).filter((item: any) => item.url && item.vcodec && item.vcodec !== 'none' && ['mp4', 'webm'].includes(item.ext) && (!item.protocol || ['http', 'https'].includes(item.protocol)))
    .filter((item: any) => !item.height || item.height <= 720)
    .sort((a: any, b: any) => (b.height ?? 0) - (a.height ?? 0) || Number(Boolean(b.acodec && b.acodec !== 'none')) - Number(Boolean(a.acodec && a.acodec !== 'none')) || Number(a.ext !== 'mp4') - Number(b.ext !== 'mp4'));
  const heights = new Set<number>();
  const result: any[] = [];
  for (const item of candidates) {
    const key = item.height ?? 0;
    if (heights.has(key)) continue;
    heights.add(key);
    result.push(item);
    if (result.length === 6) break;
  }
  return result;
}

export function mediaRequestHeaders(sourceHeaders: Record<string, string> | undefined, range: string | null) {
  const headers = new Headers();
  for (const key of ['User-Agent', 'Referer', 'Origin', 'Accept', 'Accept-Language']) {
    const value = sourceHeaders?.[key] ?? sourceHeaders?.[key.toLowerCase()];
    if (typeof value === 'string' && value.length < 1000) headers.set(key, value);
  }
  if (!headers.has('User-Agent')) headers.set('User-Agent', 'Mozilla/5.0 Radiance.down/1.0');
  if (range) headers.set('Range', range);
  return headers;
}
