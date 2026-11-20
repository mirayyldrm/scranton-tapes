// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createLocalStore } from '../services/localStore'

const parseList = (value) => (Array.isArray(value) ? value.filter(Number.isInteger) : [])

describe('createLocalStore', () => {
  beforeEach(() => window.localStorage.clear())

  it('starts from the saved value, validated by parse', () => {
    window.localStorage.setItem('test:list', JSON.stringify([3, 'x', 5]))
    const store = createLocalStore('test:list', { initial: [], parse: parseList })
    expect(store.getSnapshot()).toEqual([3, 5])
  })

  it('falls back to the initial value for corrupted JSON', () => {
    window.localStorage.setItem('test:list', '{broken')
    const store = createLocalStore('test:list', { initial: [], parse: parseList })
    expect(store.getSnapshot()).toEqual([])
  })

  it('saves changes and notifies every subscriber', () => {
    const store = createLocalStore('test:count', { initial: 0 })
    const first = vi.fn()
    const second = vi.fn()
    store.subscribe(first)
    store.subscribe(second)

    store.set((count) => count + 1)
    expect(store.getSnapshot()).toBe(1)
    expect(window.localStorage.getItem('test:count')).toBe('1')
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('does nothing when the value does not change', () => {
    const store = createLocalStore('test:same', { initial: 'office' })
    const listener = vi.fn()
    store.subscribe(listener)
    store.set('office')
    expect(listener).not.toHaveBeenCalled()
  })

  it('picks up changes made in another tab', () => {
    const store = createLocalStore('test:theme', { initial: 'office' })
    const listener = vi.fn()
    const unsubscribe = store.subscribe(listener)

    window.localStorage.setItem('test:theme', '"infinity"')
    window.dispatchEvent(new StorageEvent('storage', { key: 'test:theme' }))
    expect(store.getSnapshot()).toBe('infinity')
    expect(listener).toHaveBeenCalledTimes(1)

    unsubscribe()
    window.dispatchEvent(new StorageEvent('storage', { key: 'test:theme' }))
    expect(listener).toHaveBeenCalledTimes(1)
  })
})
