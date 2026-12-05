import { subscribeAction } from '@/action/subscribe'
import { SIGN_UP } from '@/services/anatilitics'
import { isNewSubscription } from '@/utils/isNewSubscription'

// Абонамент от отметката в поръчката. Не забавя поръчката: тече отстрани.
// Нов абонамент се отчита в Google и Meta само когато имейлът наистина е нов.
// Грешка тук никога не спира поръчката.
export const subscribeFromCheckout = (email: string): Promise<void> =>
  subscribeAction(email, 'checkout')
    .then((result) => {
      if (isNewSubscription(result)) SIGN_UP('checkout')
    })
    .catch(() => {})
