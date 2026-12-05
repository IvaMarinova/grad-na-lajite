import { beforeEach, describe, expect, it } from 'vitest'
import {
  ADD_PAYMENT_INFO,
  ADD_TO_CART,
  INITIATE_CHECKOUT,
  PURCHASE,
  SIGN_UP,
  VIEW_CONTENT,
} from '@/services/anatilitics'
import type { Product } from '@/payload-types'

// Регресия: какво сайтът праща към Google Tag Manager.
// Имената на събитията трябва да съвпадат точно с задействанията в GTM (GTM-PZFKNNKN, версия 14):
// view_content, add_to_cart, initiate_checkout, add_payment_info, purchase, sign_up.

type Push = Record<string, unknown>
const pushes = (): Push[] => (window as unknown as { dataLayer: Push[] }).dataLayer

const product = {
  id: 1,
  title: 'Град на Лъжите',
  price: 23.99,
  isOnSale: false,
} as unknown as Product

beforeEach(() => {
  ;(window as unknown as { dataLayer: Push[] }).dataLayer = []
})

describe('покупка (purchase)', () => {
  it('праща истинския номер, сумата след отстъпката, доставката, кода и продуктите', () => {
    PURCHASE('eur', 'ORD-2026-12-5-11-24-46', product, 1, {
      value: 20.39,
      shipping: 1.79,
      coupon: 'TAMNORID15',
      items: [{ item_id: '1', item_name: 'Град на Лъжите', price: 23.99, quantity: 1 }],
    })
    expect(pushes()).toEqual([
      { ecommerce: null },
      {
        event: 'purchase',
        event_id: 'purchase_ORD-2026-12-5-11-24-46',
        ecommerce: {
          transaction_id: 'ORD-2026-12-5-11-24-46',
          currency: 'EUR',
          value: 20.39,
          shipping: 1.79,
          coupon: 'TAMNORID15',
          items: [{ item_id: '1', item_name: 'Град на Лъжите', price: 23.99, quantity: 1 }],
        },
      },
    ])
  })

  it('две различни поръчки получават два различни номера', () => {
    const order = {
      value: 23.99,
      shipping: 0,
      coupon: null,
      items: [{ item_id: '1', item_name: 'x', price: 23.99, quantity: 1 }],
    }
    PURCHASE('EUR', 'ORD-A', product, 1, order)
    PURCHASE('EUR', 'ORD-B', product, 1, order)
    const ids = pushes()
      .filter((p) => p.event === 'purchase')
      .map((p) => (p.ecommerce as { transaction_id: string }).transaction_id)
    expect(ids).toEqual(['ORD-A', 'ORD-B'])
  })

  it('без код за отстъпка полето coupon липсва', () => {
    PURCHASE('EUR', 'ORD-C', product, 1, {
      value: 23.99,
      shipping: 0,
      coupon: null,
      items: [{ item_id: '1', item_name: 'x', price: 23.99, quantity: 1 }],
    })
    const purchase = pushes().find((p) => p.event === 'purchase') as {
      ecommerce: Record<string, unknown>
    }
    expect('coupon' in purchase.ecommerce).toBe(false)
  })

  it('без номер на поръчка не праща нищо', () => {
    PURCHASE('EUR', '', product, 1)
    expect(pushes()).toEqual([])
  })

  it('без данните от сървъра пак праща покупка с номера на поръчката', () => {
    PURCHASE('EUR', 'ORD-D', product, 2)
    const purchase = pushes().find((p) => p.event === 'purchase') as {
      ecommerce: Record<string, unknown>
    }
    expect(purchase.ecommerce.transaction_id).toBe('ORD-D')
    expect(purchase.ecommerce.value).toBeCloseTo(47.98)
  })
})

describe('останалите събития', () => {
  it('имената съвпадат със задействанията в GTM', () => {
    VIEW_CONTENT('EUR', product)
    ADD_TO_CART('EUR', product, 1)
    INITIATE_CHECKOUT('EUR', product, 2)
    ADD_PAYMENT_INFO('EUR', product, 1)
    SIGN_UP('popup')
    expect(pushes().map((p) => p.event)).toEqual([
      'view_content',
      'add_to_cart',
      'initiate_checkout',
      'add_payment_info',
      'sign_up',
    ])
  })

  it('стойността е цена по брой, валутата е EUR', () => {
    INITIATE_CHECKOUT('eur', product, 2)
    const e = pushes()[0].ecommerce as Record<string, unknown>
    expect(e.currency).toBe('EUR')
    expect(e.value).toBeCloseTo(47.98)
  })

  it('sign_up носи откъде е абонаментът', () => {
    SIGN_UP('checkout')
    expect(pushes()).toEqual([{ event: 'sign_up', method: 'checkout' }])
  })
})
