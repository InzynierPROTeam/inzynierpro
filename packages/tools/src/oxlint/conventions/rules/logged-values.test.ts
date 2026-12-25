import { RuleTester } from 'oxlint/plugins-dev'

import { loggedValuesRule } from './logged-values.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const file = '/repo/packages/backend/src/modules/study/application/StartSessionCommand.ts'
const error = { messageId: 'private' }

tester.run('conventions/logged-values', loggedValuesRule, {
  valid: [
    {
      filename: file,
      code: 'const log = Effect.annotateLogs({ attempts, total, reason, durationMs })',
    },
    {
      filename: file,
      code: "const log = Effect.logInfo('Purged', { count, queueKind, ids, attemptId: attempt.id, cause })",
    },
    { filename: file, code: "const log = Effect.logInfo('Started', sessionId)" },
    { filename: file, code: "const log = Effect.annotateLogs({ 'app.user.id': user.id })" },
    { filename: file, code: 'const log = Effect.logInfo(payload.id, redact(email))' },
    { filename: file, code: 'const sent = mailer.send(email)' },
    {
      filename: '/repo/packages/backend/src/modules/material-updates/application/Command.ts',
      code: 'const log = Effect.logInfo(payload)',
    },
  ],
  invalid: [
    ...[
      "Effect.logInfo('for ' + user.email)",
      'Effect.logInfo([user])',
      'Effect.logInfo(String(user.email))',
      "Effect.logInfo(user.email ?? '')",
    ].map(code => ({ filename: file, code, errors: [{ messageId: 'private' }] })),
    { filename: file, code: 'const log = Effect.logInfo(draft)', errors: [{ messageId: 'data' }] },
    {
      filename: file,
      code: "const log = Effect.logInfo('Saved', { note: input.note })",
      errors: [{ messageId: 'data' }],
    },
    {
      filename: file,
      code: "const log = Effect.logInfo('Signed in', { password, sessionToken, user })",
      errors: [error, error, error],
    },
    { filename: file, code: "const log = Effect.logInfo('Sent', userEmail)", errors: [error] },
    {
      filename: file,
      code: "const log = Effect.logInfo('Received', JSON.stringify(payload))",
      errors: [error],
    },
    {
      filename: file,
      code: "const run = Effect.withSpan('Command.execute', { attributes: { 'app.user': user.email } })",
      errors: [error],
    },
    {
      filename: file,
      code: "const run = Effect.fn('Command.execute', { attributes: { payload } })",
      errors: [error],
    },
    { filename: file, code: "const log = Effect.logInfo('Started', payload)", errors: [error] },
    { filename: file, code: 'const log = Effect.annotateLogs({ email })', errors: [error] },
    {
      filename: file,
      code: "const log = Effect.annotateLogs({ 'app.user.email': user.email })",
      errors: [error],
    },
    { filename: file, code: 'const log = Effect.logError(`Failed for ${email}`)', errors: [error] },
    {
      filename: file,
      code: 'const log = Effect.annotateCurrentSpan({ ...request })',
      errors: [error],
    },
  ],
})
