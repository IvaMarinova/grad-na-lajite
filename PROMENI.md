# Промени по сайта

Всяка промяна е в отделен клон и отделна заявка за промяна (pull request).
Най-новото е най-отгоре.

Как се връща промяна:
1. GitHub Desktop → History → десен бутон върху commit-а → Revert changes in commit → Push.
   Или в GitHub: заявката за промяна → бутон Revert → Merge.
2. Ако живият сайт е счупен и трябва да се върне веднага: Vercel → Deployments →
   предишното работещо качване → Instant Rollback (Promote to Production).

---

## 2026-12-03 · Google Analytics не отчита посетителите

**Клон:** `fix/ga-consent`
**Файл:** `src/components/CookieContent/CookieBanner.tsx`

**Проблем:** При „Приемам всички“ съгласието се пращаше към Google Tag Manager като
обикновен масив. GTM приема consent команди само като обекта `arguments`, затова
съгласието оставаше „denied“ и Google Analytics (G-33XGCQLDNV) не е отчел нито един
посетител.

**Промяна:** функцията `gtag` в банера праща `arguments`, както в `layout.tsx`.
Нищо друго не е пипано.

**Проверка след качване:** gradnalajite.bg → „Приемам всички“ → Google Analytics →
Reports → Realtime трябва да покаже 1 потребител до минута.

**Връщане:** Revert на този commit. Сайтът се връща към старото поведение
(банерът работи, но Google Analytics пак не брои).
