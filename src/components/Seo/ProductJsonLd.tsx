import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'

import type { Media } from '@/payload-types'

// Данни за Google на продуктовата страница (structured data).
// С тях Google вижда цената, наличността, баркода и марката и може да ги покаже
// направо в резултатите. Стойностите трябва да съвпадат с Google Merchant Center
// и с каталога в Meta - виж docs/FUNIYA-I-IZMERVANE.md.

const SITE_URL = 'https://gradnalajite.bg'
const BRAND = 'anilevi.soulwalks games'

// Баркодът (EAN) е залепен на фолиото на кутията. Ключът е id-то на продукта в сайта.
const GTIN_BY_PRODUCT_ID: Record<number, string> = {
  1: '3800600015179',
}

// Най-евтината доставка (BoxNow до автомат) - същата като в Merchant Center.
const SHIPPING_RATE_EUR = 1.79
const RETURN_DAYS = 14

const absoluteUrl = (url: string) => (url.startsWith('http') ? url : `${SITE_URL}${url}`)

const ProductJsonLd = async ({ description }: { description?: string | null }) => {
  const payload = await getPayload({ config: configPromise })

  const result = await payload.find({
    collection: 'product',
    limit: 1,
    where: {
      _status: {
        equals: 'published',
      },
    },
  })

  const product = result?.docs?.[0]
  if (!product) return null

  const price = Number(product.isOnSale && product.salePrice ? product.salePrice : product.price)
  if (!Number.isFinite(price) || price <= 0) return null

  const images = (product.mediaArray ?? [])
    .map((item) => item.file)
    .filter(
      (file): file is Media =>
        !!file && typeof file === 'object' && !!file.url && !!file.mimeType?.includes('image'),
    )
    .map((file) => absoluteUrl(file.url as string))

  const gtin = GTIN_BY_PRODUCT_ID[product.id]

  const data = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    sku: String(product.id),
    ...(gtin ? { gtin13: gtin } : {}),
    ...(description ? { description } : {}),
    ...(images.length ? { image: images } : {}),
    brand: { '@type': 'Brand', name: BRAND },
    offers: {
      '@type': 'Offer',
      url: `${SITE_URL}/products`,
      price: price.toFixed(2),
      priceCurrency: 'EUR',
      itemCondition: 'https://schema.org/NewCondition',
      availability:
        product.quantity > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: SHIPPING_RATE_EUR.toFixed(2),
          currency: 'EUR',
        },
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'BG' },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 2, unitCode: 'DAY' },
          transitTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 3, unitCode: 'DAY' },
        },
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'BG',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: RETURN_DAYS,
        returnMethod: 'https://schema.org/ReturnByMail',
        returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
      },
    },
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}

export default ProductJsonLd
