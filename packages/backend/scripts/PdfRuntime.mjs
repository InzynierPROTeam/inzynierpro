import { readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

const fonts = fileURLToPath(
  new URL('./standard_fonts/', import.meta.resolve('pdfjs-dist/package.json')),
)

if ((await readdir(fonts)).length === 0) {
  throw new Error(`No PDF fonts in ${fonts}`)
}

const marker = 'Art. 1.'

const document = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]/Resources<</Font<</F1 4 0 R>>>>/Contents 5 0 R>>endobj
4 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
5 0 obj<</Length 38>>stream
BT /F1 12 Tf 20 100 Td (${marker}) Tj ET
endstream endobj
trailer<</Root 1 0 R>>
%%EOF`

const task = getDocument({
  data: new TextEncoder().encode(document),
  standardFontDataUrl: fonts,
  useSystemFonts: false,
})

const page = await (await task.promise).getPage(1)
const { items } = await page.getTextContent()
const text = items.map(item => ('str' in item ? item.str : '')).join('')

await task.destroy()

if (text !== marker) {
  throw new Error(`Read "${text}" from the PDF instead of "${marker}"`)
}
