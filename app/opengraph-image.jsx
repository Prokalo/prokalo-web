import { ImageResponse } from 'next/og';

export const alt = 'Prokalo — AI agents that show their work.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#07110d', color: '#eafff3', fontFamily: 'sans-serif' }}>
        <div style={{ fontSize: 110, fontWeight: 700, letterSpacing: -2 }}>Prokalo</div>
        <div style={{ fontSize: 44, marginTop: 24, color: '#36F5A2' }}>AI agents that show their work.</div>
      </div>
    ),
    size,
  );
}
