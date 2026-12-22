import { Option } from 'effect'
import { developmentOutbox, latestSignInCode } from '~backend/runtime/email/DevelopmentOutbox.js'

const latest = await latestSignInCode(developmentOutbox)

process.stdout.write(
  Option.match(latest, {
    onNone: () => 'No sign-in code yet. Request a code on the local sign-in page.\n',
    onSome: ({ email, code }) => `Email    ${email}\nOTP      ${code}\n`,
  }),
)
