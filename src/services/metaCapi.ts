import { createHash } from 'crypto'

// Изпраща покупката към Meta директно от сървъра (Conversions API).
// Така Meta научава за поръчката, дори ако човекът е затворил страницата преди потвърждението
// или браузърът му блокира пиксела.
//
// Работи само ако:
//  - във Vercel има настройка META_CAPI_ACCESS_TOKEN (без нея не прави нищо);
//  - човекът е натиснал „Приемам всички“ (бисквитката cookie-consent=granted).
// Грешка тук никога не спира поръчката.

const META_PIXEL_ID = process.env.META_PIXEL_ID || '836568282445418'
const GRAPH_API_VERSION = 'v21.0'
const TIMEOUT_MS = 3000

type MetaPurchaseInput = {
  orderNumber: string
  email: string
  phone: string
  firstName: string
  lastName: string
  city: string
  value: number
  currency: string
  items: Array<{ item_id: string; quantity: number; price: number }>
  consent: string | null
  fbp: string | null
  fbc: string | null
  clientIp: string | null
  userAgent: string | null
  eventSourceUrl: string | null
}

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')

const normalizeText = (value?: string | null) => (value ?? '').trim().toLowerCase()

// Телефон във формат с код на държавата, само цифри (0888… → 359888…)
const normalizePhone = (value?: string | null) => {
  let digits = (value ?? '').replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.startsWith('0')) digits = `359${digits.slice(1)}`
  return digits
}

const hashed = (value: string) => (value ? [sha256(value)] : undefined)

export async function sendMetaPurchase(input: MetaPurchaseInput): Promise<void> {
  const accessToken = process.env.META_CAPI_ACCESS_TOKEN
  if (!accessToken) return
  if (input.consent !== 'granted') return

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    const body = {
      data: [
        {
          event_name: 'Purchase',
          event_time: Math.floor(Date.now() / 1000),
          // Същият номер като от браузъра, за да не се брои два пъти
          event_id: `purchase_${input.orderNumber}`,
          action_source: 'website',
          ...(input.eventSourceUrl ? { event_source_url: input.eventSourceUrl } : {}),
          user_data: {
            em: hashed(normalizeText(input.email)),
            ph: hashed(normalizePhone(input.phone)),
            fn: hashed(normalizeText(input.firstName)),
            ln: hashed(normalizeText(input.lastName)),
            ct: hashed(normalizeText(input.city).replace(/\s/g, '')),
            country: [sha256('bg')],
            ...(input.clientIp && input.clientIp !== 'unknown-ip'
              ? { client_ip_address: input.clientIp }
              : {}),
            ...(input.userAgent ? { client_user_agent: input.userAgent } : {}),
            ...(input.fbp ? { fbp: input.fbp } : {}),
            ...(input.fbc ? { fbc: input.fbc } : {}),
          },
          custom_data: {
            currency: input.currency.toUpperCase(),
            value: input.value,
            order_id: input.orderNumber,
            content_type: 'product',
            content_ids: input.items.map((item) => item.item_id),
            contents: input.items.map((item) => ({
              id: item.item_id,
              quantity: item.quantity,
              item_price: item.price,
            })),
            num_items: input.items.reduce((sum, item) => sum + item.quantity, 0),
          },
        },
      ],
    }

    const response = await fetch(
      `https://graph.facebook.com/${GRAPH_API_VERSION}/${META_PIXEL_ID}/events?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      },
    )

    if (!response.ok) {
      const text = await response.text().catch(() => '')
      console.warn('[meta_capi] purchase not accepted', response.status, text.slice(0, 300))
    }
  } catch (error) {
    console.warn(
      '[meta_capi] purchase send failed',
      error instanceof Error ? error.message : 'unknown error',
    )
  } finally {
    clearTimeout(timeout)
  }
}
