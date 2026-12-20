import Link from 'next/link';
import Image from 'next/image';
import './globals.css';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata = {
  metadataBase: new URL('https://prokalo.ai'),
  title: { default: 'Prokalo — Intelligence orchestrated.', template: '%s | Prokalo' },
  description: 'Prokalo builds orchestrated AI systems. Explore Navora, our agentic factory.',
  icons: { icon: '/prokalo-mark.svg' },
  openGraph: {
    title: 'Prokalo — Intelligence orchestrated.',
    description: 'Prokalo builds orchestrated AI systems. Explore Navora, our agentic factory.',
    url: 'https://prokalo.ai',
    siteName: 'Prokalo',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Prokalo — Intelligence orchestrated.',
    description: 'Prokalo builds orchestrated AI systems. Explore Navora, our agentic factory.',
  },
};

export default function RootLayout({children}) {
  return <html lang="en"><body className={inter.className}>
    <header className="site-header"><div className="shell nav">
      <Link href="/" className="brand" aria-label="Prokalo home">
        <Image src="/prokalo-mark.svg" width={36} height={30} alt="" priority />
        <Image src="/prokalo-wordmark.svg" width={112} height={19} alt="Prokalo" priority />
      </Link>
      <nav aria-label="Main navigation"><Link href="/navora">Navora</Link><Link className="nav-demo" href="/navora/demo">Explore demo <span className="out-arrow" aria-hidden="true"/></Link></nav>
    </div></header>
    {children}
    <footer className="site-footer"><div className="shell footer-inner"><Link href="/" className="brand"><Image src="/prokalo-mark.svg" width={25} height={21} alt="" /> Prokalo</Link><span>Intelligence orchestrated.</span><a href="https://github.com/Prokalo">GitHub <span className="out-arrow" aria-hidden="true"/></a></div></footer>
  </body></html>
}
