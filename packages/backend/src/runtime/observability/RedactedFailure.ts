import { Cause, Context, Predicate, Schema, SchemaIssue } from 'effect'
import { PersistedQueue } from 'effect/persistence'
import { Migrator, SqlError } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

const stackFrame = /^\s+at /

const formatSchemaIssue = SchemaIssue.makeFormatterStandardSchemaV1()

const withoutValues = (name: string, message: string, original: Error) => {
  const redacted = new Error(message)

  redacted.name = name
  redacted.stack = [
    `${name}: ${message}`,
    ...(original.stack?.split('\n').filter(line => stackFrame.test(line)) ?? []),
  ].join('\n')

  return redacted
}

const isDatabaseError = <Failure>(
  failure: Failure,
): failure is Failure & Error & { readonly code: string } =>
  failure instanceof Error && Predicate.hasProperty(failure, 'code') && 'severity' in failure

const databaseFields = <Failure>(failure: Failure) =>
  [
    Predicate.hasProperty(failure, 'code') && Predicate.isString(failure.code)
      ? `code ${failure.code}`
      : undefined,
    Predicate.hasProperty(failure, 'constraint') && Predicate.isString(failure.constraint)
      ? `constraint ${failure.constraint}`
      : undefined,
  ].filter(Predicate.isNotUndefined)

const failingPaths = (error: Schema.SchemaError) =>
  formatSchemaIssue(error.issue).issues.map(issue => issue.path?.map(String).join('.') ?? '')

export const redactFailure = <Failure>(failure: Failure): Failure | Error => {
  if (SqlError.isSqlError(failure)) {
    return withoutValues(
      failure._tag,
      [failure.reason._tag, ...databaseFields(failure.reason.cause)].join(', '),
      failure,
    )
  }

  if (Schema.isSchemaError(failure)) {
    return withoutValues(
      'SchemaError',
      `Invalid value at ${failingPaths(failure).join(', ')}`,
      new Error(),
    )
  }

  if (isDatabaseError(failure)) {
    return withoutValues('DatabaseError', databaseFields(failure).join(', '), failure)
  }

  if (failure instanceof InfrastructureError) {
    return new InfrastructureError({
      service: failure.service,
      cause: redactFailure(failure.cause),
    })
  }

  if (failure instanceof Migrator.MigrationError) {
    return new Migrator.MigrationError({
      kind: failure.kind,
      message: failure.message,
      cause: redactFailure(failure.cause),
    })
  }

  if (failure instanceof PersistedQueue.PersistedQueueError) {
    return new PersistedQueue.PersistedQueueError({
      message: failure.message,
      cause: redactFailure(failure.cause),
    })
  }

  return failure
}

export const redactCause = <E>(cause: Cause.Cause<E>): Cause.Cause<E | Error> =>
  Cause.fromReasons(
    cause.reasons.map(reason => {
      const annotations = Context.makeUnsafe(new Map(reason.annotations))

      if (Cause.isFailReason(reason)) {
        return Cause.makeFailReason(redactFailure(reason.error)).annotate(annotations)
      }

      if (Cause.isDieReason(reason)) {
        return Cause.makeDieReason(redactFailure(reason.defect)).annotate(annotations)
      }

      return reason
    }),
  )
