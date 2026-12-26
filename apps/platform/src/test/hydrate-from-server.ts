import type React from 'react'
import { act } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToReadableStream } from 'react-dom/server'
import { expect, onTestFinished, vi } from 'vitest'

// EXTERNAL: React logs this for every provider once its streaming server and client renderers share a process.
const sharedRendererWarning = 'Detected multiple renderers'

type HydrateFromServerInput = {
  container: Element
  serverPage: React.ReactNode
  browserPage: React.ReactNode
}

export const hydrateFromServer = async ({
  container,
  serverPage,
  browserPage,
}: HydrateFromServerInput) => {
  const stream = await renderToReadableStream(serverPage, { progressiveChunkSize: Infinity })
  await stream.allReady
  const serverHtml = await new Response(stream).text()

  const host = container.appendChild(document.createElement('div'))
  host.innerHTML = serverHtml
  const onRecoverableError = vi.fn()
  const consoleError = vi.spyOn(console, 'error')
  const hydrated = await act(async () => hydrateRoot(host, browserPage, { onRecoverableError }))

  expect(onRecoverableError).not.toHaveBeenCalled()
  expect(
    consoleError.mock.calls.filter(
      ([message]) => !String(message).startsWith(sharedRendererWarning),
    ),
  ).toEqual([])
  consoleError.mockRestore()
  onTestFinished(async () => act(async () => hydrated.unmount()))

  const server = document.createElement('div')
  server.innerHTML = serverHtml

  return { host, server }
}
