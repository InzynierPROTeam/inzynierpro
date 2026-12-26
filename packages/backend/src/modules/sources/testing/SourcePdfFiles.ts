import { pdfMediaType } from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect } from 'effect'
import { PDFDocument } from 'pdf-lib'

export const pdfOf = (pageCount: number) =>
  Effect.promise(async () => {
    const document = await PDFDocument.create()

    for (let page = 0; page < pageCount; page++) {
      document.addPage()
    }

    return new Uint8Array(await document.save())
  })

export const putFile = (uploadUrl: string, body: Uint8Array<ArrayBuffer>) =>
  Effect.promise(async () => {
    const response = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'content-type': pdfMediaType },
      body,
    })

    return response.status
  })
