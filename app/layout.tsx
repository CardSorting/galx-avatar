import type { Metadata } from 'next';
import { Inter, Orbitron } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const orbitron = Orbitron({
  subsets: ['latin'],
  variable: '--font-orbitron',
  weight: ['500', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'NanoBanana Avatar Forge',
  description: 'A powerful AI-driven avatar creator and editor using Gemini 2.5 Flash Image. Generate unique characters, apply traits, and build your collection.',
  keywords: ['avatar', 'AI', 'generator', 'Gemini', 'character', 'cyberpunk'],
  authors: [{ name: 'NanoBanana Project' }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${orbitron.variable}`}>
      <body className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans antialiased">
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}

