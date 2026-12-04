'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { GenericButton, GenericImage } from '../Generic'
import Link from 'next/link'
import cookieConsent from '@/action/cookieConsent'

const COOKIE_CONSENT_MAX_AGE = 15552000

const updateGoogleConsent = (consent: Record<string, 'granted' | 'denied'>) => {
  window.dataLayer = window.dataLayer || []

  // GTM приема consent команди само като обекта `arguments` (както в layout.tsx).
  // Обикновен масив от `...args` се игнорира и съгласието остава „denied“.
  function gtag(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer?.push(arguments)
  }

  gtag('consent', 'update', consent)
}

// Маха #cookie-settings от адреса, за да не се отвори лентата отново при презареждане.
const clearSettingsHash = () => {
  if (window.location.hash === '#cookie-settings') {
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
  }
}

const CookieBanner = () => {
  const [isOpen, setIsOpen] = useState(false)
  const bannerRef = useRef<HTMLDivElement>(null)

  // Докато банерът е отворен, страницата получава празно място отдолу колкото него.
  // Така на телефона може да се превърти до бутоните в края (напр. „Продължи“ в поръчката)
  // и банерът не ги закрива. Височината е и в CSS променливата --cookie-banner-h
  // за страници със собствено превъртане (поръчката).
  useEffect(() => {
    const banner = bannerRef.current
    if (!isOpen || !banner) return

    const reserveSpace = () => {
      document.body.style.paddingBottom = `${banner.offsetHeight}px`
      document.documentElement.style.setProperty('--cookie-banner-h', `${banner.offsetHeight}px`)
    }
    reserveSpace()

    const observer = new ResizeObserver(reserveSpace)
    observer.observe(banner)

    return () => {
      observer.disconnect()
      document.body.style.paddingBottom = ''
      document.documentElement.style.removeProperty('--cookie-banner-h')
    }
  }, [isOpen])

  // fireGrantedEvent: true само при ново натискане на „Приемам всички“.
  // При вече прието съгласие (бисквитката е там) layout.tsx слага „granted“ още при
  // зареждане и маркерите в GTM тръгват сами, затова събитието не се праща повторно
  // (иначе page_view и пикселът биха се отчели два пъти).
  const consentGrantedAdStorage = useCallback((fireGrantedEvent: boolean) => {
    updateGoogleConsent({
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
      analytics_storage: 'granted',
    })

    if (fireGrantedEvent) {
      window.dataLayer?.push({ event: 'consent_granted' })
    }
  }, [])

  const consentDeniedNonEssential = useCallback(() => {
    updateGoogleConsent({
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
    })
  }, [])

  const handleCookieConsent = useCallback(async () => {
    try {
      const cookieConsentValue = await cookieConsent()

      // Ако човек е дошъл през „Настройки на бисквитките“, лентата остава отворена.
      const settingsRequested = window.location.hash === '#cookie-settings'
      if (cookieConsentValue === 'granted') {
        consentGrantedAdStorage(false)
        setIsOpen(settingsRequested)
      } else if (cookieConsentValue === 'necessary') {
        consentDeniedNonEssential()
        setIsOpen(settingsRequested)
      } else {
        consentDeniedNonEssential()
        setIsOpen(true)
      }
    } catch {
      consentDeniedNonEssential()
      setIsOpen(true)
    }
  }, [consentDeniedNonEssential, consentGrantedAdStorage])

  const handleAccept = () => {
    document.cookie = `cookie-consent=granted; path=/; max-age=${COOKIE_CONSENT_MAX_AGE}`
    consentGrantedAdStorage(true)
    setIsOpen(false)
    clearSettingsHash()
  }

  const handleAcceptNecessary = () => {
    document.cookie = `cookie-consent=necessary; path=/; max-age=${COOKIE_CONSENT_MAX_AGE}`
    consentDeniedNonEssential()
    setIsOpen(false)
    clearSettingsHash()
  }

  useEffect(() => {
    void handleCookieConsent()
  }, [handleCookieConsent])

  // Връзка „Настройки на бисквитките“ (адрес, завършващ на #cookie-settings) отваря
  // лентата отново, за да може човек да смени или оттегли съгласието си по всяко време.
  useEffect(() => {
    const openIfRequested = () => {
      if (window.location.hash === '#cookie-settings') {
        setIsOpen(true)
      }
    }
    openIfRequested()
    window.addEventListener('hashchange', openIfRequested)
    return () => window.removeEventListener('hashchange', openIfRequested)
  }, [])

  return (
    <>
      {isOpen ? (
        <div ref={bannerRef} className="fixed bottom-0 left-0 z-50 right-0">
          <div
            className="flex flex-col gap-3 bg-purpleLight 
      px-4 py-3 md:py-4 text-sm text-slate-50 shadow-2xl md:flex-row md:items-center md:justify-between md:gap-6"
          >
            <div className="md:pl-4">
              <div className="flex items-center mb-1">
                <GenericImage
                  src="/static/cookie-image.png"
                  alt="cookie"
                  wrapperClassName="w-6 h-6 md:w-8 md:h-8 relative"
                  imageClassName="w-full h-full object-contain"
                  fill={true}
                ></GenericImage>
                <h2 className=" text-base font-semibold">Бисквитки</h2>
              </div>

              <p className="text-primaryYellow text-[13px] leading-snug md:text-sm">
                Използваме бисквитки, за да работи сайтът, да разберем кои страници са полезни и
                да измерваме рекламите си в Google, Facebook и Instagram. Можеш да приемеш всички
                или само нужните и да промениш избора си по всяко време.{' '}
                <Link href="/cookie-policy" className="w-full text-white text-center">
                  <span className="font-georgia font-[400] text-white text-[14px] underline hover:opacity-80">
                    Политика за бисквитки
                  </span>
                </Link>
              </p>
            </div>

            <div className="flex flex-row md:flex-col items-center gap-4 md:gap-2 justify-center">
              <GenericButton
                type="button"
                styleClass="!text-[12px] !px-2 !py-1"
                click={() => handleAccept()}
              >
                <p className="text-white">Приемам всички</p>
              </GenericButton>
              <button
                type="button"
                className="underline text-white hover:opacity-80"
                onClick={() => handleAcceptNecessary()}
              >
                <p className="underline">Само нужните</p>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

export default CookieBanner
