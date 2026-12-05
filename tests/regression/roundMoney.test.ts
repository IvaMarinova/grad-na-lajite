import { describe, expect, it } from 'vitest'
import { roundMoney } from '@/utils/roundMoney'

// Регресия: закръгляне на суми (ползва се в поръчката и в данните за Google/Meta).
describe('roundMoney', () => {
  it('закръгля до стотинка', () => {
    expect(roundMoney(23.99 * 0.15)).toBe(3.6)
    expect(roundMoney(47.98 - 11.04)).toBe(36.94)
    expect(roundMoney(23.99 + 1.79 - 3.6)).toBe(22.18)
    expect(roundMoney(0)).toBe(0)
  })
})
