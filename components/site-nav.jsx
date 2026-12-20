'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function SiteNav() {
  const pathname = usePathname();
  const onDemo = pathname?.startsWith('/navora/demo');
  return (
    <nav aria-label="Main navigation">
      <Link href="/navora">Navora</Link>
      {!onDemo && <Link className="nav-demo" href="/navora/demo">Explore demo <span className="out-arrow" aria-hidden="true"/></Link>}
    </nav>
  );
}
