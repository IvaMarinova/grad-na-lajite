import { withPayload } from '@payloadcms/next/withPayload'

// Адресът на теста „Кой Архетип си на масата?“ (Google Apps Script, внедрен за всеки).
const QUIZ_URL =
  'https://script.google.com/macros/s/AKfycbwvAoMVrwobHcCY1Pjegp_TTcRBdT8geBRhvauPL1Ls24zEQWP1ubElnZPZBNlB56Vz/exec'

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Your Next.js config here
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'media.gradnalajite.anilevisoulwalks.com',
        pathname: '/media/**',
      },
      {
        protocol: 'https',
        hostname: 'media.gradnalajite.anilevisoulwalks.com',
        pathname: '/media/**',
      },
    ],
  },
  async redirects() {
    return [
      // /blogs е празна страница, която пази само SEO текста на блога. Хората я пращаме към /blog.
      { source: '/blogs', destination: '/blog', permanent: true },

      // Кратки адреси за кампанията „Масата след трапезата“ (януари 2027).
      // Тестът „Кой Архетип си на масата?“ живее в Google. Всеки адрес носи етикет (src),
      // по който в таблицата на теста се вижда откъде е дошъл човекът.
      // permanent: false, за да може целта да се смени по-късно, без браузърите да я помнят.
      { source: '/test', destination: `${QUIZ_URL}?src=social`, permanent: false },
      { source: '/test-tiktok', destination: `${QUIZ_URL}?src=tiktok`, permanent: false },
      { source: '/test-mail', destination: `${QUIZ_URL}?src=mail`, permanent: false },
      { source: '/test-kutia', destination: `${QUIZ_URL}?src=kutia`, permanent: false },
      // Картичката в пратката и поканата „Покани масата“: поръчка с вече сложен код за приятел.
      {
        source: '/priatel',
        destination:
          '/checkout?order-count=1&voucher-code=PRIATEL10&utm_source=priatel&utm_medium=referral&utm_campaign=masata_yanuari',
        permanent: false,
      },
    ]
  },
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
