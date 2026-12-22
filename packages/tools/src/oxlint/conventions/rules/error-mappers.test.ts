import { RuleTester } from 'oxlint/plugins-dev'

import { errorMappersRule } from './error-mappers.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const reader = '/repo/packages/backend/src/modules/written-study/infrastructure/SqlStudyReader.ts'

tester.run('conventions/error-mappers', errorMappersRule, {
  valid: [
    { filename: reader, code: 'const find = Effect.fn(run, toStudyReadError)' },
    {
      filename: reader,
      code: 'const map = Effect.mapError(error => new NoteWriteError({ reason: error._tag }))',
    },
    {
      filename: '/repo/packages/backend/src/modules/written-study/application/Errors.ts',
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
