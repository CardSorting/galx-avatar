import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { Orbitron } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { ToastProvider } from '@/components/ui/ToastProvider';

const orbitron = Orbitron({
  subsets: ['latin'],
  variable: '--font-orbitron',
  weight: ['500', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'DreamBeesArt Avatar Forge | AI-Powered Avatar Creation',
  description: 'Create stunning AI-generated avatars with DreamBeesArt Avatar Forge. Join our creative community to design, share, and discover unique digital characters powered by Gemini AI.',
  keywords: ['avatar', 'AI', 'generator', 'Gemini', 'character', 'digital art', 'community', 'NFT'],
  authors: [{ name: 'DreamBeesArt' }],
  openGraph: {
    title: 'DreamBeesArt Avatar Forge',
    description: 'Create stunning AI-generated avatars and join our creative community.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DreamBeesArt Avatar Forge',
    description: 'Create stunning AI-generated avatars and join our creative community.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html 
      lang="en" 
      className={`${GeistSans.variable} ${GeistMono.variable} ${orbitron.variable}`}
    >
      <body className="min-h-screen bg-surface text-slate-100 font-sans antialiased">
        <AuthProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
