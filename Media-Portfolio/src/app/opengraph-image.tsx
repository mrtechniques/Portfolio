import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt = 'MR TECHNIQUES — Photography & Videography Portfolio';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          background: '#08080b',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '60px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #f59e0b, #ef4444)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                fontWeight: 900,
                fontSize: '22px',
              }}
            >
              MT
            </div>
            <div style={{ color: '#ffffff', fontSize: '24px', fontWeight: 800, letterSpacing: '2px' }}>
              MR TECHNIQUES
            </div>
          </div>
          <div
            style={{
              padding: '8px 16px',
              borderRadius: '9999px',
              background: 'rgba(245, 158, 11, 0.15)',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              color: '#fbbf24',
              fontSize: '14px',
              fontFamily: 'monospace',
            }}
          >
            MEDIA PORTFOLIO
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ color: '#ffffff', fontSize: '64px', fontWeight: 900, lineHeight: 1.1 }}>
            Photography &amp; Motion
          </div>
          <div style={{ color: '#f43f5e', fontSize: '30px', fontWeight: 600 }}>
            Editorial stills, cinematic films &amp; showreels.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            paddingTop: '24px',
            color: '#71717a',
            fontSize: '16px',
            fontFamily: 'monospace',
          }}
        >
          <div>WEDDINGS • AUTOMOTIVE • EVENTS • EDITORIAL</div>
          <div style={{ color: '#fbbf24' }}>MR TECHNIQUES</div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
