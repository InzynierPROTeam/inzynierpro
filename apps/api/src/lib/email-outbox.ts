import { appendFile, mkdir, readFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

import { signInCodeSubject } from '@inzpro/email/templates/sign-in-code'
import type { EmailAdapter } from '@opencoredev/email-sdk'
import { Option, Schema } from 'effect'

export const developmentOutbox = fileURLToPath(
  new URL('../../.outbox/emails.jsonl', import.meta.url),
)

export const outboxAdapter = (path: string): EmailAdapter => ({
  name: 'outbox',
  capabilities: {
    repeatedHeaders: false,
    idempotency: 'none',
    scheduling: false,
    personalized: 'unsupported',
  },
  async send({ to, subject, text }) {
    await mkdir(dirname(path), { recursive: true, mode: 0o700 })
    await appendFile(path, `${JSON.stringify({ to, subject, text })}\n`, { mode: 0o600 })

    return { adapter: 'outbox' }
  },
})

const decodeSignInEmail = Schema.decodeUnknownOption(
  Schema.fromJsonString(
    Schema.Struct({
      to: Schema.Union([Schema.String, Schema.Array(Schema.String)]),
      subject: Schema.Literal(signInCodeSubject),
      text: Schema.String,
    }),
  ),
)

export const latestSignInCode = async (path: string) => {
  const contents = await readFile(path, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') {
      return ''
    }

    throw error
  })

  for (const line of contents.trimEnd().split('\n').reverse()) {
    const email = decodeSignInEmail(line)

    if (Option.isNone(email)) {
      continue
    }

    const code = email.value.text.match(/\b(\d{6})\b/)?.[1]

    if (code) {
      return Option.some({ email: [email.value.to].flat().join(', '), code })
    }
  }

  return Option.none()
}
