import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Stoic Labs — Books & Notes for Baby to Senior 6';

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', background: '#000', color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' }}>
      <span style={{ fontSize: 100, fontWeight: 800 }}>STOIC LABS</span>
      <span style={{ fontSize: 32, marginTop: 30 }}>Books, Notes &amp; Revision Resources</span>
    </div>, size
  );
}
