import { describe, expect, it, vi } from 'vitest'

// Регресия: кратките адреси в next.config.mjs (картичката с QR кодовете води към тях).
vi.mock('@payloadcms/next/withPayload', () => ({ withPayload: (config: unknown) => config }))

const QUIZ =
  'https://script.google.com/macros/s/AKfycbwvAoMVrwobHcCY1Pjegp_TTcRBdT8geBRhvauPL1Ls24zEQWP1ubElnZPZBNlB56Vz/exec'

describe('кратки адреси', () => {
  it('са точно тези и водят където трябва', async () => {
    const config = (await import('../../next.config.mjs')).default as {
      redirects: () => Promise<Array<{ source: string; destination: string; permanent: boolean }>>
    }
    const list = await config.redirects()
    expect(list).toEqual([
      { source: '/blogs', destination: '/blog', permanent: true },
      { source: '/test', destination: `${QUIZ}?src=social`, permanent: false },
      { source: '/test-tiktok', destination: `${QUIZ}?src=tiktok`, permanent: false },
      { source: '/test-mail', destination: `${QUIZ}?src=mail`, permanent: false },
      { source: '/test-kutia', destination: `${QUIZ}?src=kutia`, permanent: false },
      {
        source: '/priatel',
        destination:
          '/checkout?order-count=1&voucher-code=PRIATEL10&utm_source=priatel&utm_medium=referral&utm_campaign=masata_yanuari',
        permanent: false,
      },
    ])
  })
})
