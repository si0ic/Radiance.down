# Radiance.down

A Next.js App Router project for previewing and saving public videos from supported social platforms. The interface layers the supplied shoreline photograph under a translucent glass surface and an interactive MicroSlats background.

## Run locally

Requires Node.js 20.18.1 or newer. The install step fetches yt-dlp’s official standalone binary for the current OS and architecture.

```bash
npm install
npm run dev
```

Visit <http://localhost:3000>. No API keys or secrets are required. The metadata, preview and download routes use yt-dlp through `youtube-dl-exec`. The download route streams progressive files directly and combines separate video and audio streams with `ffmpeg-static` when needed. Available qualities are capped at 720p to keep server-side work practical. The browser receives the file as an attachment through its normal download flow. yt-dlp and social platforms can change their behavior, and some hosts may block requests from cloud server IPs.

## Production build

```bash
npm run build
npm start
```

## Deploy to Vercel

Import this project into Vercel and select the Next.js framework preset. The project declares Node.js 20.18.1 or newer. No environment variables are required for the core flow. The install step replaces the wrapper’s script with yt-dlp’s standalone binary, which bundles its runtime; no separate Python setup is required. `ffmpeg-static` is included in the download route's Vercel file trace for audio/video merging. Serverless function timeouts and response-size limits on your Vercel plan still apply to large downloads. Vercel is a Node serverless environment, so test target platforms and file sizes after deployment.

Radiance.down only supports public links. Users should download only content they own or have permission to use. Review the platform terms and the project's [Terms of Service](/terms) and [Privacy Policy](/privacy).
