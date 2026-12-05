// Отговорът на абонамента. Стои отделно, защото файлът с „use server“ трябва да изнася само функции.
export type SubscribeResult =
  | {
      ok: true
      // true само когато имейлът е записан за първи път. Ако вече е бил абониран, е false.
      // По него сайтът решава дали да отчете нов абонамент в Google Analytics и Meta.
      isNew: boolean
      message: string
      discountCode?: string
      userName: string
    }
  | { ok: false; message: string; fieldErrors?: { email?: string } }
