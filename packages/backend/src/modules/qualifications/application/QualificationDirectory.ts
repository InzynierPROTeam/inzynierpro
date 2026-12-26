import { Context, Effect, Layer } from 'effect'

import { QualificationDirectoryReader } from './ports/QualificationDirectoryReader.js'

export class QualificationDirectory extends Context.Service<
  QualificationDirectory,
  (typeof QualificationDirectoryReader)['Service']
>()('backend/qualifications/QualificationDirectory') {
  static readonly layer = Layer.effect(
    QualificationDirectory,
    Effect.gen(function* () {
      const qualificationDirectoryReader = yield* QualificationDirectoryReader

      return QualificationDirectory.of({
        chambers: qualificationDirectoryReader.chambers.pipe(
          Effect.withSpan('Qualifications.QualificationDirectory.chambers'),
        ),
        sessions: qualificationDirectoryReader.sessions.pipe(
          Effect.withSpan('Qualifications.QualificationDirectory.sessions'),
        ),
        paths: qualificationDirectoryReader.paths.pipe(
          Effect.withSpan('Qualifications.QualificationDirectory.paths'),
        ),
      })
    }),
  )
}
