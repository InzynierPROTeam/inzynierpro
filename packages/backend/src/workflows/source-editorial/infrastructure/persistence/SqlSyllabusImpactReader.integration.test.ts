import { expect } from '@effect/vitest'
import { Effect } from 'effect'
import { examRuntime, publishExam } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { SyllabusImpactReader } from '../../application/ports/SyllabusImpactReader.js'

integration('the SQL syllabus impact reader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('reads the published questions and blueprint sections of a path', () =>
      Effect.gen(function* () {
        const syllabusImpactReader = yield* SyllabusImpactReader
        const exam = yield* publishExam({ sections: [{ drawn: 1, eligible: 2 }], passThreshold: 1 })
        const documentId = exam.sections[0]!.documentId

        const questions = yield* syllabusImpactReader.questions(exam.pathId, [documentId])

        expect(questions).toHaveLength(2)
        expect(questions[0]).toMatchObject({ documentId, assigned: true, essential: [] })
        expect(yield* syllabusImpactReader.questions(exam.pathId, [])).toEqual([])
        expect(yield* syllabusImpactReader.blueprintSections(exam.pathId)).toEqual([
          { name: 'Section 1', questionCount: 1, documentIds: [documentId] },
        ])
      }),
    )
  })
})
