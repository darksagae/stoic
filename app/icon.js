import { ImageResponse } from 'next/og';

export const size = { width: 512, height: 512 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', background: '#000', color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif', fontWeight: 800 }}>
      <span style={{ fontSize: 512 * 0.22 }}>STOIC</span>
      <span style={{ fontSize: 512 * 0.12, letterSpacing: 512 * 0.03 }}>LABS</span>
    </div>,
    size
  );
}
