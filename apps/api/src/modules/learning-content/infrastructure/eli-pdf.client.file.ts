import { fileURLToPath } from 'node:url'

import { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliArticleCount } from '@inzpro/domain/modules/learning-content/eli-build'
import { Option } from 'effect'
import { PDFDocument } from 'pdf-lib'

const articleMarker = /^Art\.\s*(\d+[a-z]{0,3})\./iu
const openingQuotation = '„'
const closingQuotation = '”'

export const inspectPdf = async (
  body: Uint8Array,
  countArticles: boolean,
  consolidated: boolean,
) => {
  if (!countArticles) {
    const pdf = await PDFDocument.load(body, { updateMetadata: false })

    return { pageCount: DocumentPageCount.make(pdf.getPageCount()), articleCount: Option.none() }
  }

  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')

  const standardFontDataUrl = fileURLToPath(
    new URL('./standard_fonts/', import.meta.resolve('pdfjs-dist/package.json')),
  )

  const task = pdfjs.getDocument({ data: body.slice(), standardFontDataUrl, useSystemFonts: false })

  try {
    const pdf = await task.promise
    const markers: Array<string> = []

    let insideQuotation = false

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber)
      const content = await page.getTextContent()

      const text = content.items
        .map(item => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : ''))
        .join('')

      for (const rawLine of text.split('\n')) {
        const line = rawLine.trim()

        if (line.startsWith(openingQuotation)) {
          insideQuotation = true
        }

        if (insideQuotation) {
          insideQuotation = !line.includes(closingQuotation)
          continue
        }

        const designation = articleMarker.exec(line)?.[1]

        if (designation !== undefined) {
          markers.push(designation)
        }
      }

      page.cleanup()
    }

    const baseIndex = consolidated ? markers.indexOf('1') : 0

    return {
      pageCount: DocumentPageCount.make(pdf.numPages),
      articleCount: Option.some(
        EliArticleCount.make(baseIndex < 0 ? 0 : markers.length - baseIndex),
      ),
    }
  } finally {
    await task.destroy()
  }
}
