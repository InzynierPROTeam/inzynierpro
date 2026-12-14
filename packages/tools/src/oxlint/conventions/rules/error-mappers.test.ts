import { RuleTester } from 'oxlint/plugins-dev'

import { errorMappersRule } from './error-mappers.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const reader = '/repo/apps/api/src/modules/study/infrastructure/study.reader.postgres.ts'

tester.run('conventions/error-mappers', errorMappersRule, {
  valid: [
    { filename: reader, code: 'const find = Effect.fn(run, toStudyReadError)' },
    {
      filename: reader,
      code: 'const map = Effect.mapError(error => new NoteWriteError({ reason: error._tag }))',
    },
    {
      filename: '/repo/apps/api/src/modules/study/application/errors.ts',
      code: 'const map = Effect.mapError(cause => new StudyReadError({ cause }))',
    },
  ],
  invalid: [
    {
      filename: reader,
      code: 'const writeError = Effect.mapError((cause: Cause) => new StudyWriteError({ cause }))',
      errors: [{ messageId: 'declare' }],
    },
  ],
})
