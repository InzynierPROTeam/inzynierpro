import { Option, Schema } from 'effect'

const FailedResponse = Schema.Struct({ status: Schema.Finite })

const FailedResponseWithCode = Schema.Struct({ error: Schema.Struct({ code: Schema.String }) })

export type AuthMessageLocale = 'pl' | 'en'

type AuthMessages = {
  readonly codes: Record<string, string>
  readonly oauth: Record<string, string>
  readonly oauthFailed: string
  readonly unreachable: string
  readonly rateLimited: string
  readonly failed: string
}

const accountDeletedCode = 'ACCOUNT_DELETED'

const polishAccountDeleted = 'To konto zostało usunięte.'

const englishAccountDeleted = 'This account has been deleted.'

const messages: Record<AuthMessageLocale, AuthMessages> = {
  pl: {
    codes: {
      INVALID_OTP: 'Niepoprawny kod weryfikacyjny. Sprawdź go i spróbuj ponownie.',
      OTP_EXPIRED: 'Kod weryfikacyjny wygasł. Wyślij nowy kod.',
      TOO_MANY_ATTEMPTS: 'Zbyt wiele nieudanych prób. Wyślij nowy kod.',
      SIGN_IN_CODE_NOT_SENT: 'Nie udało się wysłać kodu. Spróbuj ponownie za chwilę.',
      INVALID_EMAIL: 'Wpisz poprawny adres e-mail.',
      [accountDeletedCode]: polishAccountDeleted,
    },
    oauth: {
      access_denied: 'Logowanie Google zostało anulowane. Spróbuj ponownie lub użyj kodu e-mail.',
      [accountDeletedCode]: polishAccountDeleted,
      account_not_linked:
        'Nie udało się bezpiecznie połączyć kont. Zaloguj się kodem e-mail, aby potwierdzić adres, i spróbuj ponownie.',
    },
    oauthFailed: 'Nie udało się zalogować przez Google. Spróbuj ponownie lub użyj kodu e-mail.',
    unreachable: 'Nie udało się połączyć z serwerem. Spróbuj ponownie za chwilę.',
    rateLimited: 'Zbyt wiele prób. Odczekaj chwilę i spróbuj ponownie.',
    failed: 'Coś poszło nie tak. Spróbuj ponownie za chwilę.',
  },
  en: {
    codes: {
      INVALID_OTP: 'The verification code is incorrect. Check it and try again.',
      OTP_EXPIRED: 'The verification code has expired. Send a new one.',
      TOO_MANY_ATTEMPTS: 'Too many failed attempts. Send a new code.',
      SIGN_IN_CODE_NOT_SENT: 'The code could not be sent. Try again in a moment.',
      INVALID_EMAIL: 'Enter a valid e-mail address.',
      [accountDeletedCode]: englishAccountDeleted,
    },
    oauth: {
      access_denied: 'Google sign-in was cancelled. Try again or use an e-mail code.',
      [accountDeletedCode]: englishAccountDeleted,
      account_not_linked:
        'The accounts could not be linked safely. Sign in with an e-mail code to confirm the address and try again.',
    },
    oauthFailed: 'Could not sign in with Google. Try again or use an e-mail code.',
    unreachable: 'Could not reach the server. Try again in a moment.',
    rateLimited: 'Too many attempts. Wait a moment and try again.',
    failed: 'Something went wrong. Try again in a moment.',
  },
}

const messageFor = (entries: Record<string, string>, key: string) =>
  Option.fromNullishOr(new Map(Object.entries(entries)).get(key))

export const getOAuthErrorMessage = (error: string, locale: AuthMessageLocale = 'pl') => {
  const { oauth, oauthFailed } = messages[locale]

  return Option.getOrElse(messageFor(oauth, error), () => oauthFailed)
}

export const readAuthFailure = (error: Error) =>
  Option.map(Schema.decodeUnknownOption(FailedResponse)(error), ({ status }) => ({
    status,
    code: Option.map(
      Schema.decodeUnknownOption(FailedResponseWithCode)(error),
      response => response.error.code,
    ),
  }))

const tooManyRequestsStatus = 429

export const getAuthErrorMessage = (error: Error, locale: AuthMessageLocale = 'pl') => {
  const { codes, unreachable, rateLimited, failed } = messages[locale]

  return Option.match(readAuthFailure(error), {
    onNone: () => unreachable,
    onSome: ({ status, code }) =>
      code.pipe(
        Option.flatMap(value => messageFor(codes, value)),
        Option.getOrElse(() => (status === tooManyRequestsStatus ? rateLimited : failed)),
      ),
  })
}
