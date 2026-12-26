// Prokalo's company social links for the footer, drawn as small line icons that pick up the footer's text colour.
// Personal links (Elias's LinkedIn and GitHub) live in the Founder section on the home page.
const links = [
  { label: 'Prokalo on X', href: 'https://x.com/prokaloai', icon: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg> },
  { label: 'Prokalo on LinkedIn', href: 'https://www.linkedin.com/company/prokalo/', icon: <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="8.2" cy="8.2" r="1.3" fill="currentColor" /><path d="M8.2 11v6M11.8 17v-6M11.8 13.6c0-1.6 1.1-2.7 2.5-2.7s2.3 1 2.3 2.7V17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg> },
  { label: 'Prokalo on Instagram', href: 'https://www.instagram.com/prokaloai', icon: <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" /></svg> },
  { label: 'Prokalo on GitHub', href: 'https://github.com/Prokalo', icon: <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" /></svg> },
];

export default function FooterSocials() {
  return <nav className="footer-socials" aria-label="Social links">
    {links.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={l.label} title={l.label}>{l.icon}</a>)}
  </nav>;
}
