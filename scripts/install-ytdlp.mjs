import { chmod, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assets = {
  linux: process.arch === 'arm64' ? ['yt-dlp_linux_aarch64', 'yt-dlp'] : ['yt-dlp_linux', 'yt-dlp'],
  darwin: ['yt-dlp_macos', 'yt-dlp'],
  win32: ['yt-dlp.exe', 'yt-dlp.exe']
};
const [asset, filename] = assets[process.platform] ?? [];
if (!asset) throw new Error(`No yt-dlp standalone asset is configured for ${process.platform}.`);
const target = path.join(root, 'node_modules', 'youtube-dl-exec', 'bin', filename);
const url = `https://github.com/yt-dlp/yt-dlp/releases/latest/download/${asset}`;

const response = await fetch(url, { redirect: 'follow' });
if (!response.ok) throw new Error(`Could not download the standalone yt-dlp runtime (${response.status}).`);
await mkdir(path.dirname(target), { recursive: true });
await writeFile(target, new Uint8Array(await response.arrayBuffer()), { mode: 0o755 });
await chmod(target, 0o755);
console.log(`Installed yt-dlp standalone runtime (${asset}).`);
