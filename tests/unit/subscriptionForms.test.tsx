import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

// Проверява прозореца за -10% и формата за абонамент в страниците:
// sign_up към Google/Meta се праща само за нов имейл.

const mocks = vi.hoisted(() => ({
  subscribeAction: vi.fn(),
  SIGN_UP: vi.fn(),
  dispatch: vi.fn(),
}))

vi.mock('@/action/subscribe', () => ({ subscribeAction: mocks.subscribeAction }))
vi.mock('@/services/anatilitics', () => ({ SIGN_UP: mocks.SIGN_UP }))
vi.mock('@/hooks/redux-hooks', () => ({
  useAppDispatch: () => mocks.dispatch,
  useAppSelector: (selector: (state: unknown) => unknown) => selector({ root: { user: null } }),
}))
vi.mock('@/components/Generic', () => ({
  GenericImage: () => null,
  GenericHeading: ({ children }: { children?: React.ReactNode }) => <h2>{children}</h2>,
  GenericParagraph: ({ children }: { children?: React.ReactNode }) => <p>{children}</p>,
}))
vi.mock('@/components/Wrappers/SectionWrapper', () => ({
  default: ({ children }: { children?: React.ReactNode }) => <section>{children}</section>,
}))
vi.mock('@/assets/icons', () => ({ CloseCircle: () => null, DiscountIcon: () => null }))
vi.mock('@payloadcms/richtext-lexical/react', () => ({ RichText: () => null }))
vi.mock('@/utils/subscribeToCookie', () => ({ addSubscribeValueToCookie: vi.fn() }))
vi.mock('next/link', () => ({
  default: ({ children, href }: { children?: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}))

import SubscriptionModalClient from '@/SubsciptionModal/Component.client'
import { SubscriptionFormBlock } from '@/blocks/SubsciptionForm/Component'

const media = { url: '/x.png', alt: 'x', updatedAt: '2026-01-01' }

const submit = async (email: string) => {
  fireEvent.change(screen.getByPlaceholderText('Твоят имейл'), { target: { value: email } })
  fireEvent.click(screen.getByRole('button', { name: 'Вземи кода' }))
  await waitFor(() => expect(mocks.subscribeAction).toHaveBeenCalled())
  // изчаква отговора да бъде обработен
  await waitFor(() => expect(mocks.dispatch).toHaveBeenCalled())
}

beforeEach(() => {
  mocks.subscribeAction.mockReset()
  mocks.SIGN_UP.mockReset()
  mocks.dispatch.mockReset()
  localStorage.clear()
})
afterEach(() => cleanup())

describe('прозорецът за -10% (popup)', () => {
  const renderPopup = () => render(<SubscriptionModalClient data={{ id: 1, media } as never} />)

  it('нов имейл -> sign_up веднъж, с източник popup', async () => {
    mocks.subscribeAction.mockResolvedValue({
      ok: true,
      isNew: true,
      message: 'Готово!',
      userName: 'Играч',
    })
    renderPopup()
    await submit('nov@primer.bg')
    expect(mocks.subscribeAction).toHaveBeenCalledWith('nov@primer.bg', 'popup')
    expect(mocks.SIGN_UP).toHaveBeenCalledTimes(1)
    expect(mocks.SIGN_UP).toHaveBeenCalledWith('popup')
  })

  it('вече абониран имейл -> без sign_up, но човекът пак вижда съобщението', async () => {
    mocks.subscribeAction.mockResolvedValue({
      ok: true,
      isNew: false,
      message: 'Този имейл вече е в списъка ни. Благодарим!',
      userName: 'Играч',
    })
    renderPopup()
    await submit('vech@primer.bg')
    expect(mocks.SIGN_UP).not.toHaveBeenCalled()
    expect(mocks.dispatch).toHaveBeenCalledTimes(1)
  })

  it('грешка -> без sign_up', async () => {
    mocks.subscribeAction.mockResolvedValue({ ok: false, message: 'Нещо се обърка.' })
    renderPopup()
    fireEvent.change(screen.getByPlaceholderText('Твоят имейл'), {
      target: { value: 'x@primer.bg' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Вземи кода' }))
    await waitFor(() => expect(screen.getByText('Нещо се обърка.')).toBeTruthy())
    expect(mocks.SIGN_UP).not.toHaveBeenCalled()
  })
})

describe('формата за абонамент в страниците', () => {
  const renderForm = () =>
    render(
      <SubscriptionFormBlock
        {...({ media } as unknown as React.ComponentProps<typeof SubscriptionFormBlock>)}
      />,
    )

  it('нов имейл -> sign_up веднъж, с източник other', async () => {
    mocks.subscribeAction.mockResolvedValue({
      ok: true,
      isNew: true,
      message: 'Готово!',
      userName: 'Играч',
    })
    renderForm()
    await submit('nov@primer.bg')
    expect(mocks.subscribeAction).toHaveBeenCalledWith('nov@primer.bg', 'other')
    expect(mocks.SIGN_UP).toHaveBeenCalledTimes(1)
    expect(mocks.SIGN_UP).toHaveBeenCalledWith('other')
  })

  it('вече абониран имейл -> без sign_up', async () => {
    mocks.subscribeAction.mockResolvedValue({
      ok: true,
      isNew: false,
      message: 'Вече е в списъка.',
      userName: 'Играч',
    })
    renderForm()
    await submit('vech@primer.bg')
    expect(mocks.SIGN_UP).not.toHaveBeenCalled()
  })
})
