// @vitest-environment jsdom
import { Effect } from 'effect'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { sharePosterFile } from './actions'

const poster = new File(['png'], 'inzynierpro-streak.png', { type: 'image/png' })

let downloads: Array<string>

beforeEach(() => {
  downloads = []
  vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:poster', revokeObjectURL: () => {} })
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    downloads.push(this.download)
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'canShare')
  Reflect.deleteProperty(navigator, 'share')
})

const stubFileSharing = (share: (data: ShareData) => Promise<void>) => {
  Object.defineProperty(navigator, 'canShare', {
    configurable: true,
    value: (data: ShareData) => (data.files?.length ?? 0) > 0,
  })
  Object.defineProperty(navigator, 'share', { configurable: true, value: share })
}

test('a device that shares files opens the share sheet with the poster', async () => {
  const shared: Array<ShareData> = []
  stubFileSharing(async data => {
    shared.push(data)
  })

  await Effect.runPromise(sharePosterFile(poster))

  expect(shared).toEqual([{ files: [poster] }])
  expect(downloads).toEqual([])
})

test('a device without file sharing downloads the poster', async () => {
  await Effect.runPromise(sharePosterFile(poster))

  expect(downloads).toEqual(['inzynierpro-streak.png'])
})

test('a share sheet the browser refuses falls back to a download', async () => {
  stubFileSharing(() => Promise.reject(new DOMException('No user activation', 'NotAllowedError')))

  await Effect.runPromise(sharePosterFile(poster))

  expect(downloads).toEqual(['inzynierpro-streak.png'])
})

test('closing the share sheet is not a failure', async () => {
  stubFileSharing(() => Promise.reject(new DOMException('Share canceled', 'AbortError')))

  await expect(Effect.runPromise(sharePosterFile(poster))).resolves.toBeUndefined()
  expect(downloads).toEqual([])
})
