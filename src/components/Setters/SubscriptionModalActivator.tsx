'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { isUserSubscribed } from '@/action/subscribe/getUserSubscription'
import {
  isActive,
  isLocked,
  setLockNow,
  setForDays,
  LS_DISMISSED,
  LS_SUBSCRIBED,
  POPUP_DELAY_MS,
  POPUP_SCROLL_SHARE,
  SUB_DAYS,
} from '@/utils/newsletterPopup'

// Тук прозорецът за -10% никога не излиза сам: човекът поръчва или влиза в профила си.
const NO_POPUP_PATHS = ['/checkout', '/auth']

const SubscriptionModalActivator = () => {
  const pathname = usePathname()
  const timeOut = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (NO_POPUP_PATHS.some((path) => pathname?.startsWith(path))) return

    // 1) local fast checks
    if (isActive(LS_SUBSCRIBED)) return
    if (isActive(LS_DISMISSED)) return

    // 2) lock check (must be 30s)
    if (isLocked()) return

    let shown = false
    let cancelled = false

    const showPopup = () => {
      if (shown || cancelled) return
      shown = true
      window.removeEventListener('scroll', onScroll)
      if (timeOut.current)
        clearTimeout(timeOut.current)

        // 3) optional server check for logged-in users
      ;(async () => {
        try {
          const itIsSubscribed = await isUserSubscribed()
          if (itIsSubscribed.data === true) {
            setForDays(LS_SUBSCRIBED, SUB_DAYS)
            return
          }
        } catch {
          // ignore (offline / error) -> fallback to local rules
        }

        if (cancelled) return
        if (isActive(LS_SUBSCRIBED) || isActive(LS_DISMISSED)) return

        // 4) will show => write lock BEFORE show
        setLockNow()
        const target = document.querySelector('.REF_SUBSCRIPTION_MODAL') as HTMLElement | null
        target?.click()
      })()
    }

    // Излиза, когато човекът е разгледал половината страница или е стоял 30 секунди.
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight
      if (scrollable > 0 && window.scrollY / scrollable >= POPUP_SCROLL_SHARE) showPopup()
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    timeOut.current = setTimeout(showPopup, POPUP_DELAY_MS)

    return () => {
      cancelled = true
      window.removeEventListener('scroll', onScroll)
      if (timeOut.current) clearTimeout(timeOut.current)
    }
  }, [pathname])

  return null
}

export default SubscriptionModalActivator
