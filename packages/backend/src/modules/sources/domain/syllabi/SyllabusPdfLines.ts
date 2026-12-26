import type { PdfText } from './SyllabusReadingModel.js'

const lineTolerance = 3
const wordGap = 1

export type PdfLine = { readonly y: number; readonly texts: ReadonlyArray<PdfText> }

export const toLines = (texts: ReadonlyArray<PdfText>): ReadonlyArray<PdfLine> => {
  const lines: Array<{ y: number; texts: Array<PdfText> }> = []

  for (const text of texts.toSorted((first, second) => second.y - first.y)) {
    const line = lines.at(-1)

    if (line !== undefined && line.y - text.y <= lineTolerance) {
      line.texts.push(text)
    } else {
      lines.push({ y: text.y, texts: [text] })
    }
  }

  return lines.map(line => ({
    y: line.y,
    texts: line.texts.toSorted((first, second) => first.x - second.x),
  }))
}

export const lineText = (texts: ReadonlyArray<PdfText>) =>
  texts
    .map((text, index) => {
      const previous = texts[index - 1]

      return previous !== undefined && text.x - previous.x - previous.width >= wordGap
        ? ` ${text.text}`
        : text.text
    })
    .join('')
    .replace(/\s+/gu, ' ')
    .trim()

export const joinLines = (lines: ReadonlyArray<string>) =>
  lines.reduce((joined, line) => {
    if (joined === '') {
      return line
    }

    return /\p{L}-$/u.test(joined) && /^\p{Ll}/u.test(line)
      ? `${joined.slice(0, -1)}${line}`
      : `${joined} ${line}`
  }, '')
