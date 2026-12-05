import type { SubscribeResult } from '@/action/subscribe/types'

// Дали абонаментът е нов: имейлът е записан сега, а не е бил в списъка от преди.
// Само тогава сайтът праща „sign_up“ към Google Analytics и „Lead“ към Meta.
export const isNewSubscription = (result: SubscribeResult | null | undefined): boolean =>
  !!result && result.ok === true && result.isNew === true
