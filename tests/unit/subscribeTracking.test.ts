import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  subscribeAction: vi.fn(),
  SIGN_UP: vi.fn(),
}))

vi.mock('@/action/subscribe', () => ({ subscribeAction: mocks.subscribeAction }))
vi.mock('@/services/anatilitics', () => ({ SIGN_UP: mocks.SIGN_UP }))

import { isNewSubscription } from '@/utils/isNewSubscription'
import { subscribeFromCheckout } from '@/utils/subscribeFromCheckout'

beforeEach(() => {
  mocks.subscribeAction.mockReset()
  mocks.SIGN_UP.mockReset()
})

describe('isNewSubscription', () => {
  it('нов абонамент -> true', () => {
    expect(isNewSubscription({ ok: true, isNew: true, message: '', userName: '' })).toBe(true)
  })
  it('вече абониран -> false', () => {
    expect(isNewSubscription({ ok: true, isNew: false, message: '', userName: '' })).toBe(false)
  })
  it('грешка -> false', () => {
    expect(isNewSubscription({ ok: false, message: 'грешка' })).toBe(false)
  })
  it('липсващ отговор -> false', () => {
    expect(isNewSubscription(undefined)).toBe(false)
    expect(isNewSubscription(null)).toBe(false)
  })
})

describe('абонамент от отметката в поръчката', () => {
  it('нов имейл: отчита sign_up веднъж, с източник checkout', async () => {
    mocks.subscribeAction.mockResolvedValue({ ok: true, isNew: true, message: '', userName: '' })
    await subscribeFromCheckout('nov@primer.bg')
    expect(mocks.subscribeAction).toHaveBeenCalledWith('nov@primer.bg', 'checkout')
    expect(mocks.SIGN_UP).toHaveBeenCalledTimes(1)
    expect(mocks.SIGN_UP).toHaveBeenCalledWith('checkout')
  })

  it('вече абониран: не отчита sign_up', async () => {
    mocks.subscribeAction.mockResolvedValue({ ok: true, isNew: false, message: '', userName: '' })
    await subscribeFromCheckout('vech@primer.bg')
    expect(mocks.SIGN_UP).not.toHaveBeenCalled()
  })

  it('абонаментът е неуспешен: не отчита sign_up', async () => {
    mocks.subscribeAction.mockResolvedValue({ ok: false, message: 'грешка' })
    await subscribeFromCheckout('x@primer.bg')
    expect(mocks.SIGN_UP).not.toHaveBeenCalled()
  })

  it('мрежова грешка: не хвърля грешка нагоре (поръчката не спира) и не отчита sign_up', async () => {
    mocks.subscribeAction.mockRejectedValue(new Error('network'))
    await expect(subscribeFromCheckout('x@primer.bg')).resolves.toBeUndefined()
    expect(mocks.SIGN_UP).not.toHaveBeenCalled()
  })
})
