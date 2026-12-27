import { fileURLToPath } from 'node:url'

import { Cause, Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { SyllabusPdfReader } from '../../application/ports/SyllabusPdfReader.js'
import type { PdfPage } from '../../domain/syllabi/SyllabusReadingModel.js'

const horizontalPosition = 4
const verticalPosition = 5
const pageRightEdge = 2

const readPages = async (body: Uint8Array) => {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')

  const standardFontDataUrl = fileURLToPath(
    new URL('./standard_fonts/', import.meta.resolve('pdfjs-dist/package.json')),
  )

  const task = pdfjs.getDocument({
    data: new Uint8Array(body),
    standardFontDataUrl,
    useSystemFonts: false,
  })

  try {
    const pdf = await task.promise
    const pages: Array<PdfPage> = []

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber)
      const content = await page.getTextContent()

      pages.push({
        width: page.view[pageRightEdge] ?? 0,
        texts: content.items.flatMap(item =>
          'str' in item && item.str.trim() !== ''
            ? [
                {
                  x: Number(item.transform[horizontalPosition]),
                  y: Number(item.transform[verticalPosition]),
                  width: item.width,
                  text: item.str.trim(),
                },
              ]
            : [],
        ),
      })

      page.cleanup()
    }

    return pages
  } finally {
    await task.destroy()
  }
}

const wrap = InfrastructureError.wrap('FileSyllabusPdfReader')

export const layer = Layer.succeed(
  SyllabusPdfReader,
  SyllabusPdfReader.of({
    pages: Effect.fn('Sources.FileSyllabusPdfReader.pages')(function* (body) {
      return yield* Effect.tryPromise({
        try: () => readPages(body),
        catch: cause => new Cause.UnknownError(cause),
      })
    }, wrap),
  }),
)
