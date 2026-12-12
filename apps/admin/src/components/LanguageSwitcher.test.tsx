// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest'
import { getLocale, setLocale } from '~admin/paraglide/runtime.js'

afterEach(() => {
  document.cookie = 'inzynierpro-admin.locale=; max-age=0'
  window.history.replaceState(null, '', '/')
})

describe('language choice', () => {
  test('is remembered in the admin cookie', () => {
    void setLocale('en', { reload: false })

    expect(document.cookie).toContain('inzynierpro-admin.locale=en')
  })

  test('follows the address first', () => {
    window.history.replaceState(null, '', '/en/sign-in')

    expect(getLocale()).toBe('en')

    window.history.replaceState(null, '', '/logowanie')

    expect(getLocale()).toBe('pl')
  })
})
