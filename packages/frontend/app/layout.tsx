import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from '@/components/providers';

export const metadata: Metadata = {
  title: {
    default: 'Kosh — ZK Savings Circles',
    template: '%s | Kosh',
  },
  description:
    'The first zero-knowledge ROSCA on Midnight Network. Save together, stay private.',
  keywords: ['savings circles', 'ROSCA', 'zero knowledge', 'Midnight Network', 'tanda', 'stokvel'],
  authors: [{ name: 'Kosh Finance' }],
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Kosh — ZK Savings Circles',
    description: 'Save together, stay private. The first ZK-ROSCA on Midnight Network.',
    type: 'website',
    siteName: 'Kosh',
  },
};

export const viewport: Viewport = {
  themeColor: '#06070B',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-background text-text-primary antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
