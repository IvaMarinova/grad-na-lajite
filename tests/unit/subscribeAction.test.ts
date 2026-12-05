import { beforeEach, describe, expect, it, vi } from 'vitest'

// Базата (Payload) се подменя с фалшива, за да видим точно какво връща абонаментът.
const db = vi.hoisted(() => ({
  users: [] as Array<Record<string, unknown>>,
  subscriptions: [] as Array<Record<string, unknown>>,
  createError: null as unknown,
  created: [] as Array<Record<string, unknown>>,
}))

vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({
  getPayload: async () => ({
    find: async ({
      collection,
      where,
    }: {
      collection: string
      where: Record<string, { equals: string }>
    }) => {
      const list = collection === 'users' ? db.users : db.subscriptions
      const [field, cond] = Object.entries(where)[0]
      return { docs: list.filter((doc) => doc[field] === cond.equals) }
    },
    create: async ({ data }: { data: Record<string, unknown> }) => {
      if (db.createError) throw db.createError
      db.created.push(data)
      return { id: 999, ...data }
    },
    update: async () => ({}),
  }),
}))

import { subscribeAction } from '@/action/subscribe'

beforeEach(() => {
  db.users = []
  db.subscriptions = []
  db.createError = null
  db.created = []
})

describe('subscribeAction - кога абонаментът е нов', () => {
  it('нов имейл: записва се и isNew е true', async () => {
    const res = await subscribeAction('Nov@Primer.bg', 'popup')
    expect(res.ok).toBe(true)
    expect(res.ok && res.isNew).toBe(true)
    expect(db.created).toHaveLength(1)
    expect(db.created[0].email).toBe('nov@primer.bg')
  })

  it('имейлът вече е абониран: нищо не се записва и isNew е false', async () => {
    db.subscriptions = [{ id: 67, email: 'vech@primer.bg', discountCode: 'AAAA-BBBB' }]
    const res = await subscribeAction('vech@primer.bg', 'popup')
    expect(res.ok).toBe(true)
    expect(res.ok && res.isNew).toBe(false)
    expect(db.created).toHaveLength(0)
  })

  it('вече абониран, но изписан с главни букви и интервали: пак е стар (isNew false)', async () => {
    db.subscriptions = [{ id: 67, email: 'vech@primer.bg' }]
    const res = await subscribeAction('  VECH@Primer.BG ', 'checkout')
    expect(res.ok && res.isNew).toBe(false)
    expect(db.created).toHaveLength(0)
  })

  it('два записа едновременно (базата отказва повторение): isNew е false', async () => {
    db.createError = { data: { errors: [{ message: 'Value must be unique' }] } }
    const res = await subscribeAction('dvoen@primer.bg', 'popup')
    expect(res.ok).toBe(true)
    expect(res.ok && res.isNew).toBe(false)
  })

  it('регистриран потребител без абонамент: записва се и isNew е true', async () => {
    db.users = [
      { id: 5, email: 'user@primer.bg', role: 'user', subscribed: false, firstName: 'Мария' },
    ]
    const res = await subscribeAction('user@primer.bg', 'other')
    expect(res.ok && res.isNew).toBe(true)
    expect(db.created).toHaveLength(1)
  })

  it('празен имейл: грешка, нищо не се записва', async () => {
    const res = await subscribeAction('   ', 'popup')
    expect(res.ok).toBe(false)
    expect(db.created).toHaveLength(0)
  })

  it('друга грешка в базата: ok е false (не се отчита абонамент)', async () => {
    db.createError = new Error('connection lost')
    const res = await subscribeAction('greshka@primer.bg', 'popup')
    expect(res.ok).toBe(false)
  })
})
