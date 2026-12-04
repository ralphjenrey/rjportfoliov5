import { ImageResponse } from 'next/og'

export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

// Full-bleed square: iOS applies its own corner mask.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(180deg, #5ac8fa, #0a64ff)', color: '#fff', fontSize: 84, fontWeight: 700, letterSpacing: -4 }}>
        RJ
      </div>
    ),
    size,
  )
}
