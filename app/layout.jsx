import Link from 'next/link';
import Image from 'next/image';
import './globals.css';
import './signal.css';
import { Inter } from 'next/font/google';
import SiteNav from '../components/site-nav';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata = {
  metadataBase: new URL('https://prokalo.ai'),
  title: { default: 'Prokalo — AI agents that show their work', template: '%s | Prokalo' },
  description: 'Navora is a software factory of AI agents that records every decision, so runs can be inspected, replayed and stopped. Built by Prokalo.',
  icons: { icon: '/prokalo-mark.svg' },
  openGraph: {
    title: 'Prokalo — AI agents that show their work',
    description: 'Navora is a software factory of AI agents that records every decision, so runs can be inspected, replayed and stopped. Built by Prokalo.',
    url: 'https://prokalo.ai',
    siteName: 'Prokalo',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Prokalo — AI agents that show their work',
    description: 'Navora is a software factory of AI agents that records every decision, so runs can be inspected, replayed and stopped. Built by Prokalo.',
  },
};

export default function RootLayout({children}) {
  return <html lang="en" suppressHydrationWarning><body className={inter.className}>
    <script dangerouslySetInnerHTML={{__html:`try{var t=localStorage.getItem('prokalo-theme');if(!t)t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='dark'}`}}/>
    <header className="site-header"><div className="shell nav">
      <Link href="/" className="brand" aria-label="Prokalo home">
        <Image src="/prokalo-mark.svg" width={36} height={30} alt="" priority />
        <Image src="/prokalo-wordmark.svg" width={112} height={19} alt="Prokalo" priority />
      </Link>
      <SiteNav/>
    </div></header>
    {children}
    <footer className="site-footer"><div className="shell footer-inner"><Link href="/" className="brand"><Image src="/prokalo-mark.svg" width={25} height={21} alt="" /> Prokalo</Link><span>Intelligence orchestrated.</span><a href="mailto:elias@prokalo.ai">Get in touch</a><a href="https://github.com/Prokalo">GitHub <span className="out-arrow" aria-hidden="true"/></a><span>© 2026 Prokalo</span></div><div className="shell sg-footer-mark" aria-hidden="true"><Image className="sg-footer-dark" src="/prokalo-wordmark-outline.svg" width={918} height={154} alt="" /><Image className="sg-footer-light" src="/prokalo-wordmark-outline-light.svg" width={918} height={154} alt="" /></div></footer>
  </body></html>
}
