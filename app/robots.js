export default function robots() {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/brand' },
    sitemap: 'https://prokalo.ai/sitemap.xml',
  };
}
