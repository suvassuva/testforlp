import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { ImageResponse } from 'next/og'

const WIDTH = 1200
const HEIGHT = 630

let logoDataURL: Promise<string> | null = null

function loadLogo() {
  logoDataURL ||= readFile(path.join(process.cwd(), 'public', 'attica_logo.png')).then(
    (buffer) => `data:image/png;base64,${buffer.toString('base64')}`,
  )
  return logoDataURL
}

function titleFontSize(title: string) {
  if (title.length <= 34) return 76
  if (title.length <= 56) return 64
  if (title.length <= 80) return 54
  return 46
}

/** Renders the branded 1200x630 featured image for a blog as PNG bytes. */
export async function renderBlogTitleCard(title: string) {
  const cleanTitle = title.replace(/\s+/g, ' ').trim().slice(0, 120)
  const logo = await loadLogo()

  const image = new ImageResponse(
    (
      <div
        style={{
          background: 'linear-gradient(135deg, #7a0f14 0%, #b71920 55%, #8e1318 100%)',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          justifyContent: 'space-between',
          padding: '56px 72px',
          width: '100%',
        }}
      >
        <div style={{ alignItems: 'center', display: 'flex' }}>
          <div
            style={{
              background: '#ffffff',
              borderRadius: 18,
              display: 'flex',
              padding: '14px 24px',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" height={66} src={logo} width={208} />
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              background: '#d29a2e',
              borderRadius: 4,
              display: 'flex',
              height: 8,
              marginBottom: 28,
              width: 140,
            }}
          />
          <div
            style={{
              color: '#ffffff',
              display: 'flex',
              fontSize: titleFontSize(cleanTitle),
              lineHeight: 1.15,
            }}
          >
            {cleanTitle}
          </div>
        </div>
        <div
          style={{
            color: '#fff1a8',
            display: 'flex',
            fontSize: 28,
            justifyContent: 'space-between',
          }}
        >
          <span>Attica Gold Company</span>
          <span>atticagoldcompany.com</span>
        </div>
      </div>
    ),
    { height: HEIGHT, width: WIDTH },
  )

  return Buffer.from(await image.arrayBuffer())
}

