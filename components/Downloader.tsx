'use client';

import { FormEvent, useMemo, useState } from 'react';

type Format = { id: string; ext: string; height: number | null; label: string; filesize: number | null; hasAudio: boolean };
type Result = { title: string; thumbnail: string | null; duration: number | null; uploader: string | null; formats: Format[]; previewFormat: string };
type Stage = 'idle' | 'loading' | 'ready' | 'downloading';

export default function Downloader() {
  const [url, setUrl] = useState('');
  const [stage, setStage] = useState<Stage>('idle');
  const [result, setResult] = useState<Result | null>(null);
  const [selectedFormat, setSelectedFormat] = useState('');
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const [determinate, setDeterminate] = useState(false);
  const [preview, setPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const previewUrl = useMemo(() => result ? `/api/preview?url=${encodeURIComponent(url)}&format=${encodeURIComponent(selectedFormat || result.previewFormat)}` : '', [url, result, selectedFormat]);

  async function analyze(event?: FormEvent) {
    event?.preventDefault();
    setError(''); setResult(null); setPreview(false); setCopied(false);
    const clean = url.trim();
    if (!clean) { setError('Paste a video link to get started.'); return; }
    setStage('loading');
    try {
      const response = await fetch(`/api/info?url=${encodeURIComponent(clean)}`);
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'This video could not be read.');
      setResult(body); setSelectedFormat(body.previewFormat); setStage('ready');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'This video could not be read.'); setStage('idle');
    }
  }

  async function paste() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) return;
      setUrl(text.trim()); setError(''); setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch { setError('Clipboard access is unavailable. Paste the link into the field instead.'); }
  }

  function download() {
    if (!result) return;
    setStage('downloading'); setProgress(0); setDeterminate(false); setError('');
    const xhr = new XMLHttpRequest();
    xhr.open('GET', `/api/download?url=${encodeURIComponent(url.trim())}&format=${encodeURIComponent(selectedFormat)}`);
    xhr.responseType = 'blob';
    xhr.onprogress = (event) => { if (event.lengthComputable) { setDeterminate(true); setProgress(Math.min(99, Math.round((event.loaded / event.total) * 100))); } };
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        xhr.response.text().then((raw: string) => { try { setError(JSON.parse(raw).error || 'The download could not be completed.'); } catch { setError('The download could not be completed.'); } setStage('ready'); });
        return;
      }
      const disposition = xhr.getResponseHeader('Content-Disposition') || '';
      const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
      let filename = 'radiance-video.mp4';
      try { if (encoded) filename = decodeURIComponent(encoded); } catch { /* use the safe default */ }
      const objectUrl = URL.createObjectURL(xhr.response);
      const anchor = document.createElement('a'); anchor.href = objectUrl; anchor.download = filename; document.body.append(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      setProgress(100); setStage('ready');
    };
    xhr.onerror = () => { setError('The connection dropped before the file finished. Please try again.'); setStage('ready'); };
    xhr.ontimeout = () => { setError('The download took too long to respond. Please try again.'); setStage('ready'); };
    // Leave a small buffer below the 60 second Vercel route limit.
    xhr.timeout = 59_000;
    xhr.send();
  }

  return <div className="downloader-wrap">
    <form className="link-form glass-panel" onSubmit={(event) => analyze(event)}>
      <span className="link-symbol" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M10 13.5a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.7 1.7M14 10.5a4.5 4.5 0 0 0-6.4 0l-3 3A4.5 4.5 0 0 0 11 19.9l1.7-1.7"/></svg></span>
      <label className="sr-only" htmlFor="video-url">Video link</label>
      <input id="video-url" type="url" value={url} onChange={(event) => { setUrl(event.target.value); setError(''); }} placeholder="Paste a video link here" autoComplete="url" />
      <button type="button" className="paste-button" onClick={paste}>{copied ? 'Pasted' : 'Paste link'}</button>
      <button className="submit-button" type="submit" disabled={stage === 'loading'}><span>{stage === 'loading' ? 'Checking' : 'Preview'}</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M10 5l5 5-5 5"/></svg></button>
    </form>
    {error && <p className="error-message" role="alert">{error}</p>}
    {stage === 'loading' && <div className="result-card loading-card" aria-label="Loading video details"><div className="skeleton skeleton-thumb"/><div className="result-details"><div className="skeleton skeleton-line long"/><div className="skeleton skeleton-line short"/><div className="skeleton skeleton-action"/></div></div>}
    {result && <div className="result-card">
      <div className="thumbnail-frame">{preview ? <video src={previewUrl} poster={result.thumbnail || undefined} controls autoPlay playsInline /> : result.thumbnail ? <><img src={result.thumbnail} alt="Video thumbnail" /><button className="play-button" aria-label="Preview video" onClick={() => setPreview(true)}><svg viewBox="0 0 20 20"><path d="m7 4 9 6-9 6z"/></svg></button></> : <div className="thumbnail-fallback">Video preview</div>}</div>
      <div className="result-details"><p className="result-kicker">Video details</p><h2>{result.title}</h2><p className="result-meta">{result.uploader ? `${result.uploader} · ` : ''}{formatDuration(result.duration)}</p>
        <div className="download-row"><label htmlFor="quality">Quality</label><select id="quality" value={selectedFormat} onChange={(event) => setSelectedFormat(event.target.value)}>{result.formats.map((format) => <option value={format.id} key={format.id}>{format.label} · {format.ext.toUpperCase()}{format.filesize ? ` · ${formatSize(format.filesize)}` : ''}</option>)}</select><button className="download-button" onClick={download} disabled={stage === 'downloading'}>{stage === 'downloading' ? 'Saving…' : 'Download'}<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v9m-4-4 4 4 4-4M4 14v2h12v-2"/></svg></button></div>
        {stage === 'downloading' && <div className="progress-row" role="status"><div className={`progress-track ${determinate ? '' : 'indeterminate'}`}><span style={determinate ? { width: `${progress}%` } : undefined} /></div><span>{determinate ? `${progress}% · saving to this device` : 'Preparing file…'}</span></div>}
        {progress === 100 && stage === 'ready' && <p className="download-complete" role="status">Your download is ready.</p>}
      </div>
    </div>}
    <p className="rights-footnote">Please only save content you have the right to use.</p>
  </div>;
}

function formatDuration(seconds: number | null) {
  if (!seconds || !Number.isFinite(seconds)) return 'Duration unavailable';
  const minutes = Math.floor(seconds / 60), remainder = Math.floor(seconds % 60);
  return minutes > 59 ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}:${String(remainder).padStart(2, '0')}` : `${minutes}:${String(remainder).padStart(2, '0')}`;
}
function formatSize(bytes: number) { return bytes > 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.round(bytes / 1_000)} KB`; }
