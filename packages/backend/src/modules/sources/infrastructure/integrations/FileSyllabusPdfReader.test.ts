import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from '@effect/vitest'
import { Effect, Option } from 'effect'
import { PDFDocument, StandardFonts } from 'pdf-lib'

import { SyllabusPdfReader } from '../../application/ports/SyllabusPdfReader.js'
import * as IarpSyllabusParsing from '../../domain/syllabi/IarpSyllabusParsing.js'
import * as PiibSyllabusParsing from '../../domain/syllabi/PiibSyllabusParsing.js'
import type { ReadRow } from '../../domain/syllabi/SyllabusReadingModel.js'
import * as FileSyllabusPdfReader from './FileSyllabusPdfReader.js'

const fixtures = new URL('../../../../../private-fixtures/', import.meta.url)

const pagesOf = (body: Uint8Array) => SyllabusPdfReader.use(reader => reader.pages(body))

const fixturePages = (directory: string) => {
  const folder = new URL(`${directory}/`, fixtures)
  const [file = ''] = readdirSync(folder)

  return pagesOf(readFileSync(new URL(file, folder)))
}

const flagged = (rows: ReadonlyArray<ReadRow>) =>
  rows.flatMap((row, index) => (row.problems.length > 0 ? [index + 1] : []))

describe('FileSyllabusPdfReader', () => {
  it.layer(FileSyllabusPdfReader.layer)(it => {
    it.effect('reads the texts of each page with their positions', () =>
      Effect.gen(function* () {
        const pdf = yield* Effect.promise(() => PDFDocument.create())
        const font = yield* Effect.promise(() => pdf.embedFont(StandardFonts.Helvetica))

        pdf.addPage([595, 842]).drawText('Prawo', { x: 118, y: 671, size: 10, font })

        const [page] = yield* pagesOf(yield* Effect.promise(() => pdf.save()))

        expect(page?.width).toBe(595)
        expect(page?.texts).toEqual([expect.objectContaining({ x: 118, y: 671, text: 'Prawo' })])
      }),
    )

    describe.skipIf(!existsSync(fileURLToPath(fixtures)))(
      'the published lists kept as private fixtures (#225)',
      () => {
        it.effect('reads the PIIB list of legal acts', () =>
          Effect.gen(function* () {
            const read = PiibSyllabusParsing.parse(yield* fixturePages('piib-acts'), 'legal_acts')

            expect(read.stateDate).toEqual(Option.some('2026-01-01'))
            expect(read.rows).toHaveLength(133)
            expect(read.rows.flatMap(row => row.paths)).toHaveLength(7579)
            expect(flagged(read.rows)).toEqual([57])
          }),
        )

        it.effect('reads the PIIB list of standards', () =>
          Effect.gen(function* () {
            const read = PiibSyllabusParsing.parse(yield* fixturePages('piib-norms'), 'standards')

            expect(read.stateDate).toEqual(Option.some('2026-01-01'))
            expect(read.rows).toHaveLength(143)
            expect(read.rows.flatMap(row => row.paths)).toHaveLength(8152)
            expect(flagged(read.rows)).toEqual([113])
          }),
        )

        it.effect('reads the IARP list', () =>
          Effect.gen(function* () {
            const read = IarpSyllabusParsing.parse(yield* fixturePages('iarp-autumn'))

            expect(read.stateDate).toEqual(Option.some('2026-08-31'))
            expect(read.rows).toHaveLength(60)
            expect(read.rows.flatMap(row => row.paths)).toHaveLength(360)
            expect(flagged(read.rows)).toEqual([31])
            expect(
              read.rows
                .flatMap(row => row.paths)
                .filter(path => Option.contains(path.depth, 'detailed')),
            ).toHaveLength(143)
          }),
        )
      },
    )
  })
})
