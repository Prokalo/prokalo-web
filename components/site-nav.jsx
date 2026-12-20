'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function SiteNav() {
  const pathname = usePathname();
  const onDemo = pathname?.startsWith('/navora/demo');
  const [theme, setTheme] = useState('dark');
  useEffect(() => { setTheme(document.documentElement.dataset.theme || 'dark'); }, []);
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('prokalo-theme', next); } catch {}
    setTheme(next);
  };
  return (
    <nav aria-label="Main navigation">
      <Link href="/navora">Navora</Link>
      {!onDemo && <Link className="nav-demo" href="/navora/demo">Explore demo <span className="out-arrow" aria-hidden="true"/></Link>}
      <button type="button" className="theme-toggle" onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
        {theme === 'dark' ? '☀' : '☾'}
      </button>
    </nav>
  );
}
