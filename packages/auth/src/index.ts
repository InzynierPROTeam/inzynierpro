import { defineRequestState } from '@better-auth/core/context'
import { mcp } from '@better-auth/mcp'
import { appName } from '@inzpro/config/app'
import { PgPool } from '@inzpro/db/pool'
import { Email } from '@inzpro/domain/common/email'
import { Uuid } from '@inzpro/domain/common/id'
import { signInCodeLength } from '@inzpro/domain/modules/identity/sign-in-code'
import { normalizeProfileName } from '@inzpro/domain/modules/profiles/profile'
import { EmailService } from '@inzpro/email/email-service'
import { getSender } from '@inzpro/email/lib/address'
import { SignInCode, signInCodeSubject } from '@inzpro/email/templates/sign-in-code'
import { Redis } from '@inzpro/redis'
import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware, isAPIError } from 'better-auth/api'
import { emailOTP } from 'better-auth/plugins'
import { Context, Duration, Effect, Exit, Layer, Option, Redacted, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { Base64 } from 'effect/encoding'
// EXTERNAL: Better Auth endpoint declarations reference zod internals; this import makes them nameable in emitted declarations.
import type {} from 'zod/v4/core'

import { mcpOptions } from './mcp.js'
import { generateUserName } from './user-name.js'

const signInOtpType = 'sign-in'

const logByLevel = {
  debug: Effect.logDebug,
  info: Effect.logInfo,
  warn: Effect.logWarning,
  error: Effect.logError,
}

export const authBasePath = '/api/v1/auth'

export type AuthConfig = {
  readonly secret: Redacted.Redacted
  readonly baseUrl: URL
  readonly adminUrl: URL
  readonly trustedOrigins: ReadonlyArray<string>
  readonly cookiesDomain: Option.Option<string>
  readonly trustedClientIpHeader: Option.Option<string>
  readonly google: Option.Option<{
    readonly clientId: string
    readonly clientSecret: Redacted.Redacted
  }>
}

type PgPoolClient = (typeof PgPool)['Service']

type RedisClient = (typeof Redis)['Service']

type EmailServiceClient = (typeof EmailService)['Service']

const signInCodeLifetime = Duration.minutes(5)

const rejectedSessionStatus = 'UNAUTHORIZED'

// EXTERNAL: Better Auth warns without an origin, although revocation makes no request.
const revocationOrigin = 'http://session-revocation.invalid'
const revocationSecretBytes = 32

const generateRevocationSecret = SecureRandom.SecureRandom.pipe(
  Effect.flatMap(secureRandom => secureRandom.randomBytes(revocationSecretBytes)),
  Effect.map(Base64.encode),
  Effect.provide(SecureRandom.layerWebCrypto),
)

const incrementWithTtl = `
  local value = redis.call('INCR', KEYS[1])
  if value == 1 then
    redis.call('EXPIRE', KEYS[1], ARGV[1])
  end
  return value
`

const decodeEmail = Schema.decodeUnknownSync(Email)

const sessionStorageOptions = (redis: RedisClient) => ({
  secondaryStorage: {
    get: (key: string) => redis.get(key),
    set: async (key: string, value: string, ttl?: number) => {
      await (ttl === undefined
        ? redis.set(key, value)
        : redis.set(key, value, { expiration: { type: 'EX', value: ttl } }))
    },
    delete: async (key: string) => {
      await redis.del(key)
    },
    getAndDelete: (key: string) => redis.getDel(key),
    increment: async (key: string, ttl: number) =>
      Number(await redis.eval(incrementWithTtl, { keys: [key], arguments: [String(ttl)] })),
  },
  session: {
    modelName: 'auth_sessions',
    storeSessionInDatabase: true,
    fields: {
      userId: 'user_id',
      expiresAt: 'expires_at',
      ipAddress: 'ip_address',
      userAgent: 'user_agent',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  },
})

const loggerOptions = (runPromise: <A, E>(effect: Effect.Effect<A, E>) => Promise<A>) => ({
  level: 'warn' as const,
  // EXTERNAL: Better Auth logger arguments may contain sign-in codes; forward only the message.
  log: (level: keyof typeof logByLevel, message: string) => {
    void runPromise(logByLevel[level]('[Auth]:', message))
  },
})

const sendSignInCodePath = '/email-otp/send-verification-otp'

const SignInCodeRequest = Schema.Struct({ email: Schema.String })

// EXTERNAL: Better Auth reports send success even when email delivery fails.
const signInCodeNotSent = defineRequestState(() => false)

export const signInCodeNotSentError = {
  code: 'SIGN_IN_CODE_NOT_SENT',
  message: 'The sign-in code could not be sent.',
}

export const accountDeletedError = {
  code: 'ACCOUNT_DELETED',
  message: 'This account has been deleted.',
}

const isPendingDeletion = Schema.is(Schema.Struct({ deletionRequestedAt: Schema.Date }))

const makeAuth = (
  config: AuthConfig,
  pool: PgPoolClient,
  redis: RedisClient,
  emails: EmailServiceClient,
  runPromise: <A, E>(effect: Effect.Effect<A, E>) => Promise<A>,
  runPromiseExit: <A, E>(effect: Effect.Effect<A, E>) => Promise<Exit.Exit<A, E>>,
) => {
  const sessionStorage = sessionStorageOptions(redis)

  return betterAuth({
    appName,
    secret: Redacted.value(config.secret),
    baseURL: config.baseUrl.origin,
    basePath: authBasePath,
    trustedOrigins: [...config.trustedOrigins],
    socialProviders: Option.match(config.google, {
      onNone: () => ({}),
      onSome: google => ({
        google: {
          prompt: 'select_account',
          clientId: google.clientId,
          clientSecret: Redacted.value(google.clientSecret),
        },
      }),
    }),
    database: pool,
    secondaryStorage: sessionStorage.secondaryStorage,
    databaseHooks: {
      user: {
        create: {
          before: async user => {
            const name = normalizeProfileName(user.name)

            if (name !== '') {
              return { data: { ...user, name } }
            }

            return {
              data: await runPromise(
                Effect.gen(function* () {
                  const secureRandom = yield* SecureRandom.SecureRandom
                  const nameSeed = yield* Schema.decodeEffect(Uuid)(yield* secureRandom.uuidV7())

                  return { ...user, name: yield* generateUserName(nameSeed) }
                }).pipe(Effect.provide(SecureRandom.layerWebCrypto)),
              ),
            }
          },
        },
      },
      session: {
        create: {
          before: async (session, context) => {
            if (context === null) {
              throw APIError.from('INTERNAL_SERVER_ERROR', {
                code: 'SESSION_WITHOUT_REQUEST',
                message: 'A session can only be created during an authentication request.',
              })
            }

            if (
              isPendingDeletion(await context.context.internalAdapter.findUserById(session.userId))
            ) {
              throw APIError.from('FORBIDDEN', accountDeletedError)
            }
          },
        },
        update: {
          // EXTERNAL: Better Auth renews the Redis entry before it updates the database row.
          before: async (_session, context) => {
            const token = context?.context.session?.session.token

            if (context === null || token === undefined) {
              return true
            }

            const record = await context.context.adapter.findOne({
              model: 'session',
              where: [{ field: 'token', value: token }],
            })

            if (record !== null) {
              return true
            }

            await context.context.internalAdapter.deleteSession(token)

            return false
          },
        },
        delete: {
          // EXTERNAL: Better Auth removes the Redis entry before the database row, not after it.
          after: async session => {
            await sessionStorage.secondaryStorage.delete(session.token)
          },
        },
      },
    },
    session: sessionStorage.session,
    rateLimit: {
      // EXTERNAL: Better Auth enables rate limiting only in production by default.
      enabled: true,
      storage: 'secondary-storage',
    },
    plugins: [
      mcp(mcpOptions(config)),
      emailOTP({
        otpLength: signInCodeLength,
        expiresIn: Duration.toSeconds(signInCodeLifetime),
        storeOTP: 'hashed',
        sendVerificationOTP: async ({ email, otp, type }) => {
          if (type !== signInOtpType) {
            return
          }

          const sent = await runPromiseExit(
            emails
              .send({
                from: getSender('info'),
                to: [decodeEmail(email)],
                subject: signInCodeSubject,
                template: SignInCode({
                  code: otp,
                  expiresInMinutes: Duration.toMinutes(signInCodeLifetime),
                }),
              })
              .pipe(
                Effect.tapError(error => Effect.logError('[Auth]: Sign-in code not sent.', error)),
              ),
          )

          if (Exit.isFailure(sent)) {
            await signInCodeNotSent.set(true)
          }
        },
      }),
    ],
    advanced: {
      // EXTERNAL: Better Auth disables origin validation in tests by default; enable it explicitly.
      disableOriginCheck: false,
      ipAddress: {
        ipAddressHeaders: Option.toArray(config.trustedClientIpHeader),
      },
      database: { generateId: false },
      cookiePrefix: 'inzynierpro',
      crossSubDomainCookies: Option.match(config.cookiesDomain, {
        onNone: () => undefined,
        onSome: domain => ({ enabled: true, domain }),
      }),
    },
    user: {
      modelName: 'users',
      fields: {
        emailVerified: 'email_verified',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
      additionalFields: {
        privateProfile: {
          type: 'boolean',
          fieldName: 'private_profile',
          required: false,
          defaultValue: false,
          input: false,
        },
        deletionRequestedAt: {
          type: 'date',
          fieldName: 'deletion_requested_at',
          required: false,
          input: false,
          returned: false,
        },
      },
    },
    account: {
      modelName: 'auth_accounts',
      accountLinking: {
        enabled: true,
        trustedProviders: [],
        requireLocalEmailVerified: true,
        allowDifferentEmails: false,
      },
      fields: {
        userId: 'user_id',
        accountId: 'account_id',
        providerId: 'provider_id',
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
        accessTokenExpiresAt: 'access_token_expires_at',
        refreshTokenExpiresAt: 'refresh_token_expires_at',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
    },
    verification: {
      modelName: 'auth_verifications',
      storeInDatabase: true,
      fields: {
        expiresAt: 'expires_at',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
    },
    hooks: {
      before: createAuthMiddleware(async ctx => {
        if (ctx.path !== sendSignInCodePath) {
          return
        }

        const email = Schema.decodeUnknownOption(SignInCodeRequest)(ctx.body)

        const found = await Option.match(email, {
          onNone: () => Promise.resolve(null),
          onSome: request => ctx.context.internalAdapter.findUserByEmail(request.email),
        })

        if (isPendingDeletion(found?.user)) {
          throw APIError.from('FORBIDDEN', accountDeletedError)
        }
      }),
      after: createAuthMiddleware(async ctx => {
        if (ctx.path === sendSignInCodePath && (await signInCodeNotSent.get())) {
          throw APIError.from('SERVICE_UNAVAILABLE', signInCodeNotSentError)
        }
      }),
    },
    disabledPaths: ['/update-user'],
    telemetry: { enabled: false },
    logger: loggerOptions(runPromise),
  })
}

export type BetterAuth = ReturnType<typeof makeAuth>

export class Auth extends Context.Service<Auth, BetterAuth>()('Auth') {}

export class SessionRevocation extends Context.Service<
  SessionRevocation,
  { readonly revokeAll: (userId: string) => Promise<void> }
>()('SessionRevocation') {}

type SessionOwner = {
  readonly $context: Promise<{
    readonly internalAdapter: {
      readonly deleteUserSessions: (userId: string) => Promise<void>
    }
  }>
}

const revocationBy = (auth: SessionOwner) =>
  SessionRevocation.of({
    revokeAll: async userId => (await auth.$context).internalAdapter.deleteUserSessions(userId),
  })

export const isSessionRejected = (error: Error) =>
  isAPIError(error) && error.status === rejectedSessionStatus

export const layer = (config: AuthConfig) =>
  Layer.effectContext(
    Effect.gen(function* () {
      const pgPool = yield* PgPool
      const redis = yield* Redis
      const emailService = yield* EmailService
      const context = yield* Effect.context()

      const auth = makeAuth(
        config,
        pgPool,
        redis,
        emailService,
        Effect.runPromiseWith(context),
        Effect.runPromiseExitWith(context),
      )

      return Context.make(Auth, auth).pipe(Context.add(SessionRevocation, revocationBy(auth)))
    }),
  )

export const sessionRevocationLayer = Layer.effect(
  SessionRevocation,
  Effect.gen(function* () {
    const pgPool = yield* PgPool
    const redis = yield* Redis
    const context = yield* Effect.context()
    const secret = yield* generateRevocationSecret

    return revocationBy(
      betterAuth({
        appName,
        secret,
        baseURL: revocationOrigin,
        database: pgPool,
        ...sessionStorageOptions(redis),
        telemetry: { enabled: false },
        logger: loggerOptions(Effect.runPromiseWith(context)),
      }),
    )
  }),
)
