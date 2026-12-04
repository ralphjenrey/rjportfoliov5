import { ImageResponse } from 'next/og'

export const ogSize = { width: 1200, height: 630 }

// Glass card over the ambient wallpaper, in the same palette as the site.
export function ogImage({ eyebrow, title, subtitle, footer }: { eyebrow: string; title: string; subtitle: string; footer: string }) {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', padding: 56, background: '#f2f2f7',
        backgroundImage: 'radial-gradient(circle at 10% 8%, rgba(10,132,255,.45), transparent 55%), radial-gradient(circle at 95% 30%, rgba(191,90,242,.35), transparent 50%), radial-gradient(circle at 55% 110%, rgba(48,209,200,.4), transparent 55%)' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '52px 60px', borderRadius: 44,
          background: 'rgba(255,255,255,.62)', border: '1.5px solid rgba(255,255,255,.9)', boxShadow: '0 20px 60px rgba(40,60,120,.18)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{ width: 64, height: 64, borderRadius: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(180deg, #5ac8fa, #0a64ff)', color: '#fff', fontSize: 28, fontWeight: 700 }}>RJ</div>
            <div style={{ fontSize: 28, color: 'rgba(60,60,67,.75)' }}>{eyebrow}</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ fontSize: title.length > 26 ? 64 : 76, fontWeight: 700, letterSpacing: -2.5, color: '#000', lineHeight: 1.05 }}>{title}</div>
            <div style={{ fontSize: 32, color: 'rgba(60,60,67,.8)', lineHeight: 1.35 }}>{subtitle}</div>
          </div>
          <div style={{ display: 'flex', fontSize: 24, color: '#0066d6', fontWeight: 600 }}>{footer}</div>
        </div>
      </div>
    ),
    ogSize,
  )
}
