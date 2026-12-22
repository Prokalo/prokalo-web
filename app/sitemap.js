const base = 'https://prokalo.ai';

export default function sitemap() {
  return ['', '/navora', '/navora/demo', '/navora/replay'].map((path) => ({
    url: base + path,
    changeFrequency: 'monthly',
    priority: path === '' ? 1 : 0.8,
  }));
}
