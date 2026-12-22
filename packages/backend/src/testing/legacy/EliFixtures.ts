import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'

import { Effect } from 'effect'
import { HttpClient, HttpClientResponse } from 'effect/http'

const files = new Map(
  Object.entries({
    '/eli/acts/DU/1994/414': '1994-414.json',

    '/eli/acts/DU/2024/725': '2024-725.json',
    '/eli/acts/DU/2024/725/text.html': '2024-725.html.gz',
    '/eli/acts/DU/2024/725/text/T/D20240725L.pdf': '2024-725.pdf',
    '/eli/acts/DU/2025/9996': 'fixture-act.json',
    '/eli/acts/DU/2025/9996/text.html': 'fixture-act.html',
    '/eli/acts/DU/2025/9996/text/O/D20251080.pdf': '2025-1080.pdf',
    '/eli/acts/DU/2025/9997': 'fixture-amendment-9997.json',
    '/eli/acts/DU/2025/9997/text.html': 'fixture-amendment-9997.html',
    '/eli/acts/DU/2025/9997/text/O/D20251080.pdf': '2020-1.pdf',
    '/eli/acts/DU/2025/9995': 'fixture-amendment-9995.json',
    '/eli/acts/DU/2025/9995/text.html': 'fixture-amendment-9995.html',
    '/eli/acts/DU/2025/9995/text/O/D20251080.pdf': '2024-725.pdf',
    '/eli/acts/DU/2025/9999': 'fixture-amendment.json',
    '/eli/acts/DU/2025/9999/text.html': 'fixture-amendment.html',
    '/eli/acts/DU/2025/9999/text/O/D20251080.pdf': '2025-1080.pdf',
    '/eli/acts/DU/2025/1535': '2025-1535.json',
    '/eli/acts/DU/2025/1535/text/O/D20251535.pdf': '2025-1535.pdf',
    '/eli/acts/DU/2025/1847': '2025-1847.json',
    '/eli/acts/DU/2025/1080': '2025-1080.json',
    '/eli/acts/DU/2025/1080/text/O/D20251080.pdf': '2025-1080.pdf',

    '/eli/acts/DU/2025/418': '2025-418.json',
    '/eli/acts/DU/2025/418/text/T/D20250418L.pdf': '2025-418.pdf',
    '/eli/acts/DU/2020/1': '2020-1.json',
    '/eli/acts/DU/2020/1/text.html': '2020-1.html.gz',
    '/eli/acts/DU/2020/1/text/O/D20200001.pdf': '2020-1.pdf',
  }),
)

export const recordedEli = HttpClient.make(request =>
  Effect.promise(async () => {
    const url = new URL(request.url)

    if (url.origin === 'https://api.sejm.gov.pl' && url.pathname === '/eli/acts/DU/1900/1') {
      return HttpClientResponse.fromWeb(request, new Response(null, { status: 404 }))
    }

    const fixture = files.get(url.pathname)

    if (fixture === undefined || url.origin !== 'https://api.sejm.gov.pl') {
      throw new Error(`No recorded ELI request for ${url.href}`)
    }

    const bytes = await readFile(new URL(`../fixtures/eli/${fixture}`, import.meta.url))
    const body = fixture.endsWith('.gz') ? gunzipSync(bytes) : bytes

    return HttpClientResponse.fromWeb(request, new Response(new Uint8Array(body)))
  }),
)
