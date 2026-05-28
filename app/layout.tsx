import type { Metadata } from 'next';
import { IBM_Plex_Mono, Space_Grotesk } from 'next/font/google';
import 'katex/dist/katex.min.css';
import { AppStateProvider } from '@/components/quantum-state-context';
import './globals.css';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-sans'
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500', '600']
});

export const metadata: Metadata = {
  title: 'The Quantum Interface',
  description: 'A multi-realm dashboard with a single state-driven interface.'
};

export const viewport = {
  width: 'device-width',
  initialScale: 1
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${spaceGrotesk.variable} ${ibmPlexMono.variable}`}>
      <body suppressHydrationWarning>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var raw = localStorage.getItem('the-quantum-interface-state-v1');
                  if (!raw) return;
                  var parsed = JSON.parse(raw);
                  window.__QI_STATE__ = parsed;
                  if (parsed && parsed.realm) {
                    document.documentElement.dataset.realm = parsed.realm;
                  }
                } catch (error) {}
              })();
            `
          }}
        />
        <AppStateProvider>{children}</AppStateProvider>
      </body>
    </html>
  );
}