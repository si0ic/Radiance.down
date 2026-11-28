import Downloader from '@/components/Downloader';
import MicroSlats from '@/components/MicroSlats';
import SiteFooter from '@/components/SiteFooter';

export default function Home() {
  return <main className="home-shell">
    <div className="photo-backdrop" aria-hidden="true" />
    <div className="wave-field" aria-hidden="true">
      <MicroSlats style={{ width: '100%', height: '600px', position: 'relative' }} preset="swell" color="#A855F7" glintColor="#ffffff" backgroundColor="#120f17" slatWidth={10} slatHeight={25} gap={3} roundness={0.75} interactive cursorStrength={1} cursorSize={40} swirl={0} trail={1.4} lean={0} intro scale={1.5} speed={0.6} direction={250} chop={0.55} stretch={0} glint={0.7} contrast={1.25} perspective={0.55} fog={0.55} introDuration={1.5} paused={false} />
    </div>
    <section className="glass-frame" aria-label="Video download">
      <header className="site-header">
        <a className="wordmark" href="/" aria-label="Radiance.down home"><span>Radiance<span className="wordmark-dot">.</span>down</span></a>
        <nav aria-label="Main navigation"><a href="#download">Download</a><a href="/terms">Terms</a><a href="/privacy">Privacy</a></nav>
        <a className="contact-link" href="#contact">Contact</a>
      </header>
      <div className="hero-copy">
        <div className="hero-main">
          <div id="download"><Downloader /></div>
          <div className="platform-row" aria-label="Supported platforms">
            <span className="platform-label">Instagram, YouTube, Pinterest and more</span><PlatformLogo name="instagram" /><PlatformLogo name="youtube" /><PlatformLogo name="pinterest" /><PlatformLogo name="facebook" /><PlatformLogo name="tiktok" /><PlatformLogo name="x" />
          </div>
        </div>
      </div>
      <SiteFooter />
    </section>
  </main>;
}

function PlatformLogo({ name }: { name: 'instagram'|'youtube'|'pinterest'|'facebook'|'tiktok'|'x' }) {
  const paths: Record<typeof name, React.ReactNode> = {
    instagram: <><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="18" cy="6" r=".8" fill="currentColor" stroke="none"/></>,
    youtube: <><path d="M22 12s0-3.2-.4-4.8a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8C22 15.2 22 12 22 12Z"/><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none"/></>,
    pinterest: <><circle cx="12" cy="12" r="9.2"/><path d="M10 17.5c.7-1 1-2.3 1.3-3.4.3.6 1.1 1.1 2.2 1.1 2.6 0 4.3-2.4 4.3-5.2 0-2.4-2.1-4.6-5.3-4.6-3.8 0-5.8 2.7-5.8 5 0 1.4.5 2.7 1.7 3.2.2.1.5 0 .6-.3l.2-.8c.1-.3.1-.4-.1-.7-.4-.5-.7-1.1-.7-2 0-2 1.5-3.8 4-3.8 2.2 0 3.4 1.3 3.4 3.1 0 2.4-1.1 4.4-2.7 4.4-.9 0-1.6-.8-1.4-1.8.3-1.2.8-2.6.8-3.5 0-.8-.4-1.4-1.2-1.4-1 0-1.8 1-1.8 2.4 0 .9.3 1.5.3 1.5l-1.2 5c-.4 1.6-.1 3.6 0 3.8"/></>,
    facebook: <><path d="M13.7 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5H17V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.3H7.7v3.1h2.7v8z" fill="currentColor" stroke="none"/></>,
    tiktok: <><path d="M14 3v11.2a3.3 3.3 0 1 1-2.8-3.2V8.1a6.3 6.3 0 1 0 5.8 6.2V8.8a8.2 8.2 0 0 0 4 1.1V7a5.3 5.3 0 0 1-4-4z" fill="currentColor" stroke="none"/></>,
    x: <><path d="M4 4h4.4l11.6 16h-4.4L4 4Z"/><path d="m20 4-6.2 7M4 20l6.8-7.6"/></>
  };
  return <span className="platform-icon" title={name}><svg viewBox="0 0 24 24" role="img" aria-label={name} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg></span>;
}
