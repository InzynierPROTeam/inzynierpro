import { describe, expect, it } from '@effect/vitest'
import { Option } from 'effect'
import { PDFDocument, StandardFonts } from 'pdf-lib'

import * as FileEliPdfParsing from './FileEliPdfParsing.js'

const pdfOf = async (pages: ReadonlyArray<ReadonlyArray<string>>) => {
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)

  for (const lines of pages) {
    const page = pdf.addPage()

    lines.forEach((line, index) => page.drawText(line, { x: 40, y: 700 - index * 30, font }))
  }

  return pdf.save()
}

const read = async (pages: ReadonlyArray<ReadonlyArray<string>>, consolidated: boolean) => {
  const result = await FileEliPdfParsing.inspectPdf(await pdfOf(pages), true, consolidated)

  return [result.pageCount, Option.getOrNull(result.articleCount)]
}

const announcement = ['Art. 7. of the announcement', 'Art. 1. first', 'Art. 2. second']

describe('inspectPdf', () => {
  it('counts only the pages of a text whose articles are not needed', async () => {
    const result = await FileEliPdfParsing.inspectPdf(await pdfOf([[], []]), false, false)

    expect(result).toEqual({ pageCount: 2, articleCount: Option.none() })
  })

  it.each([
    { consolidated: false, articles: 3 },
    { consolidated: true, articles: 2 },
  ])('counts articles, a consolidated text from art. 1: $consolidated', async row => {
    expect(await read([announcement], row.consolidated)).toEqual([1, row.articles])
  })

  it('skips the articles quoted from another act', async () => {
    expect(
      await read([['Art. 1. first', '„Art. 9. quoted', 'Art. 10. quoted”'], ['Art. 2.']], false),
    ).toEqual([2, 2])
  })
})
