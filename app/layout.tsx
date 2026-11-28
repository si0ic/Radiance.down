import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Radiance.down | Bring the video closer',
  description: 'Preview a public video, choose a quality, and save it to your device.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
